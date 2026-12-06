const photos = Array.from(document.getElementById("preview-photos").content.querySelectorAll("img"));
const stages = Array.from(document.querySelectorAll(".preview-stage"));
const playButton = document.getElementById("play-both");
const replayButton = document.getElementById("replay");
const statusEl = document.querySelector(".preview-status");
const motionNote = document.querySelector(".preview-motion-note");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

let currentPhoto = 0;
let previousPhoto = null;
let playing = false;

function updateMotionNote() {
    motionNote.hidden = !motionPreference.matches;
}
updateMotionNote();
motionPreference.addEventListener("change", updateMotionNote);

function createPhoto(index) {
    const image = document.importNode(photos[index], true);
    image.draggable = false;
    return image;
}

async function animate(image, keyframes, duration) {
    if (motionPreference.matches || !image.animate) return;
    const animation = image.animate(keyframes, {
        duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
    });
    await animation.finished.catch(() => {});
    animation.cancel();
}

const effects = {
    tilt: {
        out: [
            { transform: "translateY(0) rotate(0deg)", opacity: 1 },
            { transform: "translateY(-10px) rotate(-3deg)", opacity: 0 },
        ],
        in: [
            { transform: "translateY(18px) rotate(3deg)", opacity: 0 },
            { transform: "translateY(0) rotate(0deg)", opacity: 1 },
        ],
        outDuration: 180,
        inDuration: 320,
    },
    blur: {
        out: [
            { filter: "blur(0px)", opacity: 1 },
            { filter: "blur(10px)", opacity: 0 },
        ],
        in: [
            { filter: "blur(10px)", opacity: 0 },
            { filter: "blur(0px)", opacity: 1 },
        ],
        outDuration: 260,
        inDuration: 440,
    },
};

async function transition(stage, fromIndex, toIndex, image) {
    const outgoing = createPhoto(fromIndex);
    await outgoing.decode();
    stage.replaceChildren(outgoing, image);
    if (stage.dataset.effect === "hearts") {
        await window.heartShatter(stage, outgoing, image, () => {
            outgoing.hidden = true;
            image.hidden = false;
        });
        outgoing.remove();
        return;
    }
    const effect = effects[stage.dataset.effect];

    await animate(outgoing, effect.out, effect.outDuration);
    // Swap visibility in one task so the two photos never appear together.
    outgoing.hidden = true;
    image.hidden = false;
    await animate(image, effect.in, effect.inDuration);
    outgoing.remove();
}

async function play(replay = false) {
    if (playing || (replay && previousPhoto === null)) return;
    playing = true;
    playButton.disabled = true;
    replayButton.disabled = true;
    const fromIndex = replay ? previousPhoto : currentPhoto;
    const toIndex = replay ? currentPhoto : (currentPhoto + 1) % photos.length;

    try {
        // Decode the photos before starting any preview.
        const images = stages.map(() => createPhoto(toIndex));
        await Promise.all(images.map(async (image) => {
            image.hidden = true;
            await image.decode();
        }));
        await Promise.all(stages.map((stage, index) => transition(stage, fromIndex, toIndex, images[index])));
        previousPhoto = fromIndex;
        currentPhoto = toIndex;
        statusEl.textContent = `Photo ${currentPhoto + 1} of ${photos.length} · Only one photo at a time in each preview.`;
    } catch {
        stages.forEach((stage) => stage.replaceChildren(createPhoto(currentPhoto)));
        statusEl.textContent = "Couldn't load this photo. Please try again.";
    } finally {
        playing = false;
        playButton.disabled = false;
        replayButton.disabled = previousPhoto === null;
    }
}

playButton.addEventListener("click", () => play());
replayButton.addEventListener("click", () => play(true));
