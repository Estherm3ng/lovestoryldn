const imageContainerEl = document.querySelector(".image-container");
const slides = Array.from(imageContainerEl.querySelectorAll("span"));
const prevEl = document.getElementById("prev");
const nextEl = document.getElementById("next");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let currentIndex = 0;
let isTransitioning = false;

imageContainerEl.setAttribute("role", "region");
imageContainerEl.setAttribute("aria-roledescription", "carousel");
imageContainerEl.setAttribute("aria-label", "Love story photos");
imageContainerEl.setAttribute("aria-live", "polite");

slides.forEach((slide, index) => {
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
    slide.setAttribute("aria-hidden", String(index !== currentIndex));

    const image = slide.querySelector("img");
    image.draggable = false;
});

[prevEl, nextEl].forEach((button) => {
    button.disabled = slides.length < 2;
});

function preloadNeighbors() {
    if (!slides.length) return;
    [-1, 0, 1].forEach((offset) => {
        const index = (currentIndex + offset + slides.length) % slides.length;
        slides[index].querySelector("img").loading = "eager";
    });
}

async function moveSlide(direction) {
    if (slides.length < 2 || isTransitioning) return;
    isTransitioning = true;

    const nextIndex = (currentIndex + direction + slides.length) % slides.length;
    const outgoing = slides[currentIndex];
    const incoming = slides[nextIndex];
    const image = incoming.querySelector("img");
    image.loading = "eager";

    // Load the next photo before moving the current one out.
    try {
        await image.decode();
    } catch {
        // A missing image must not lock the navigation controls.
    }

    const animations = [];
    const animate = async (slide, keyframes, duration) => {
        if (reducedMotion.matches || !slide.animate) return;
        const animation = slide.animate(keyframes, {
            duration,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both",
        });
        animations.push(animation);
        // Cancellation should still allow navigation to finish.
        await animation.finished.catch(() => {});
    };

    try {
        await animate(outgoing, [
            { transform: "translateX(0)", opacity: 1 },
            { transform: `translateX(${-direction * 8}%)`, opacity: 0 },
        ], 180);

        // Hide the old slide before showing the new one: never two photos at once.
        outgoing.setAttribute("aria-hidden", "true");
        incoming.setAttribute("aria-hidden", "false");
        currentIndex = nextIndex;

        await animate(incoming, [
            { transform: `translateX(${direction * 8}%)`, opacity: 0 },
            { transform: "translateX(0)", opacity: 1 },
        ], 320);
    } finally {
        animations.forEach((animation) => animation.cancel());
        isTransitioning = false;
        preloadNeighbors();
    }
}

prevEl.addEventListener("click", () => moveSlide(-1));
nextEl.addEventListener("click", () => moveSlide(1));

document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof Element &&
            event.target.closest("input, textarea, select, [contenteditable]"))) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        moveSlide(event.key === "ArrowRight" ? 1 : -1);
    }
});

let touchStart = null;
imageContainerEl.addEventListener("touchstart", (event) => {
    touchStart = event.touches.length === 1
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
        : null;
}, { passive: true });

imageContainerEl.addEventListener("touchend", (event) => {
    if (!touchStart) return;
    const dx = touchStart.x - event.changedTouches[0].clientX;
    const dy = touchStart.y - event.changedTouches[0].clientY;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        moveSlide(dx > 0 ? 1 : -1);
    }
}, { passive: true });

imageContainerEl.addEventListener("touchcancel", () => {
    touchStart = null;
}, { passive: true });

preloadNeighbors();
