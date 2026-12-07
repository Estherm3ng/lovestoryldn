// ADD PHOTOS HERE: copy the file into asset/ and add its path below.
// Photos appear in this order. No image count or animation settings need changing.
const PHOTO_PATHS = [
    "asset/IMG_2280 2.jpg",
    "asset/IMG_2281 2.jpg",
    "asset/IMG_2282 2.jpg",
    "asset/IMG_2283 2.jpg",
    "asset/IMG_2284 2.jpg",
    "asset/IMG_2285 2.jpg",
    "asset/IMG_2286 2.jpg",
    "asset/IMG_2287 2.jpg",
    "asset/IMG_2288 2.jpg",
    "asset/IMG_2289 2.jpg",
    "asset/IMG_2290 2.jpg",
    "asset/IMG_2291 2.jpg",
    "asset/IMG_2292 2.jpg",
    "asset/IMG_2293 2.jpg",
    "asset/IMG_2294 2.jpg",
    "asset/IMG_2295 2.jpg",
    "asset/IMG_2296 2.jpg",
    "asset/IMG_2297 2.jpg",
    "asset/IMG_2298 2.jpg",
    "asset/IMG_2299 2.jpg",
    "asset/IMG_2300 2.jpg",
    "asset/IMG_2301 2.jpg",
    "asset/IMG_2302 2.jpg",
    "asset/IMG_2303 2.jpg",
    "asset/IMG_2304 2.jpg",
    "asset/IMG_2305 2.jpg",
    "asset/IMG_2306 2.jpg",
    "asset/IMG_2307 2.jpg",
    "asset/IMG_2308 2.jpg",
    "asset/IMG_2309 2.jpg",
    "asset/IMG_2310 2.jpg",
    "asset/IMG_2311 2.jpg",
    "asset/IMG_2312 2.jpg",
    "asset/IMG_2313 2.jpg",
    "asset/IMG_2314 2.jpg",
    "asset/IMG_2315 2.jpg",
    "asset/IMG_2316 2.jpg",
    "asset/IMG_2317 2.jpg",
    "asset/IMG_2318 2.jpg",
    "asset/IMG_2319 2.jpg",
    "asset/IMG_2320 2.jpg",
    "asset/IMG_2321 2.jpg",
    "asset/IMG_2322 2.jpg",
    "asset/IMG_2323 2.jpg",
    "asset/IMG_2324 2.jpg",
    "asset/IMG_2325 2.jpg",
    "asset/IMG_2326 2.jpg",
    "asset/IMG_2327 2.jpg",
    "asset/IMG_2328 2.jpg",
    "asset/IMG_2329 2.jpg",
];

const imageContainerEl = document.querySelector(".image-container");
const prevEl = document.getElementById("prev");
const nextEl = document.getElementById("next");
const controlsEl = document.querySelector(".btn-container");
const touchScreen = window.matchMedia("(pointer: coarse)");

let currentIndex = 0;
let isTransitioning = false;

const slides = PHOTO_PATHS.map((src, index) => {
    const slide = document.createElement("span");
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", `${index + 1} of ${PHOTO_PATHS.length}`);
    slide.setAttribute("aria-hidden", String(index !== currentIndex));

    const image = document.createElement("img");
    image.loading = index === currentIndex ? "eager" : "lazy";
    image.src = src;
    image.alt = `Love story photo ${index + 1}`;
    image.draggable = false;
    image.addEventListener("load", () => {
        if (slides[currentIndex]?.querySelector("img") === image) updateDesktopLayout(image);
    });
    slide.appendChild(image);
    return slide;
});
imageContainerEl.replaceChildren(...slides);

[prevEl, nextEl].forEach((button) => {
    button.disabled = slides.length < 2;
});

function desktopPhotoLayout(image) {
    const stage = imageContainerEl.getBoundingClientRect();
    const controls = controlsEl.getBoundingClientRect();
    const rootStyle = getComputedStyle(document.documentElement);
    const gapRatio = parseFloat(rootStyle.getPropertyValue("--controls-gap-ratio"));
    const inset = parseFloat(rootStyle.getPropertyValue("--page-inset"));
    const availableControlsWidth = Math.max(1, document.documentElement.clientWidth - 2 * inset);
    const buttonWidth = Math.max(prevEl.offsetWidth, nextEl.offsetWidth);
    const centerY = stage.top + stage.height / 2;

    // Fit inside the 85% photo area while keeping button gaps proportional to
    // the displayed photo. Once the photo stops growing, its gaps stop too.
    const sideWidth = Math.max(1, (availableControlsWidth - 2 * buttonWidth) / (1 + 2 * gapRatio));
    const sideScale = Math.min(stage.width / image.naturalWidth,
        sideWidth / image.naturalWidth, stage.height / image.naturalHeight);
    const aboveScale = Math.max(0, Math.min(stage.width / image.naturalWidth,
        stage.height / image.naturalHeight,
        (controls.top - centerY) / (image.naturalHeight / 2 + gapRatio * image.naturalWidth)));
    const beside = sideScale >= aboveScale;
    const scale = Math.max(sideScale, aboveScale);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const gap = width * gapRatio;
    const controlsWidth = beside ? width + 2 * (buttonWidth + gap)
        : Math.max(width, prevEl.offsetWidth + nextEl.offsetWidth + gap);
    return { width, height, controlsWidth: Math.min(availableControlsWidth, controlsWidth) };
}

function updateDesktopLayout(image = slides[currentIndex]?.querySelector("img")) {
    if (touchScreen.matches || !image?.naturalWidth) return;
    const layout = desktopPhotoLayout(image);
    const style = document.documentElement.style;
    style.setProperty("--photo-width", `${layout.width}px`);
    style.setProperty("--photo-height", `${layout.height}px`);
    style.setProperty("--controls-width", `${layout.controlsWidth}px`);
}

window.addEventListener("resize", () => updateDesktopLayout());
document.addEventListener("fullscreenchange", () => updateDesktopLayout());
touchScreen.addEventListener("change", () => updateDesktopLayout());
document.fonts.ready.then(() => updateDesktopLayout());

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

    const swap = () => {
        outgoing.setAttribute("aria-hidden", "true");
        incoming.setAttribute("aria-hidden", "false");
        currentIndex = nextIndex;
        updateDesktopLayout(image);
    };

    try {
        // Decode before breaking the photo apart so reassembly is ready to paint.
        const source = outgoing.querySelector("img");
        await Promise.all([source.decode(), image.decode()]);
        await heartShatter(imageContainerEl, source, image, swap, direction);
    } catch {
        // A missing image or unsupported canvas must not lock navigation.
        swap();
    } finally {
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

// Render real photo fragments, rather than laying decorative hearts over a fade.
async function heartShatter(container, source, target, swap, direction = 1) {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (motion.matches || !context || !width || !height ||
        !source.naturalWidth || !target.naturalWidth) {
        swap();
        return;
    }

    const stage = container.getBoundingClientRect();
    const bounds = source.getBoundingClientRect();
    const box = { x: bounds.left - stage.left, y: bounds.top - stage.top,
        width: bounds.width, height: bounds.height };
    const fit = (image) => {
        if (!touchScreen.matches) {
            const layout = desktopPhotoLayout(image);
            return { x: (width - layout.width) / 2, y: (height - layout.height) / 2,
                width: layout.width, height: layout.height };
        }
        const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        return { x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2,
            width: w, height: h };
    };
    const from = fit(source);
    const to = fit(target);
    const heartColor = getComputedStyle(container).getPropertyValue("--accent-pink").trim();
    const baseColumns = Math.max(4, Math.min(8, Math.round(from.width / 72)));
    const baseRows = Math.max(3, Math.min(12, Math.round(baseColumns * from.height / from.width)));
    // Increase both dimensions to roughly double the pieces, keeping hearts proportional.
    const columns = Math.round(baseColumns * Math.SQRT2);
    const rows = Math.round(baseRows * Math.SQRT2);
    const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
    const mix = (a, b, amount) => a + (b - a) * amount;
    const ease = (t) => t * t * (3 - 2 * t);
    const easeOut = (t) => 1 - (1 - t) ** 3;
    // A repeatable scatter makes replay useful and avoids a different random jump.
    const random = (seed) => {
        const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
        return value - Math.floor(value);
    };
    const pieces = Array.from({ length: columns * rows }, (_, index) => {
        const col = index % columns;
        const row = Math.floor(index / columns);
        const u = (col + 0.5) / columns;
        const v = (row + 0.5) / rows;
        const margin = Math.max(from.width / columns, to.width / columns) * 0.6;
        return {
            col, row, u, v,
            x: clamp(width / 2 + (u - 0.5) * width * 1.08 +
                (random(index + 1) - 0.5) * width * 0.2 * direction, margin, width - margin),
            y: clamp(height / 2 + (v - 0.5) * height * 1.04 +
                (random(index + 77) - 0.5) * height * 0.18, margin, height - margin),
            rotation: (random(index + 151) - 0.5) * 2.6 * direction,
            scale: 0.55 + random(index + 229) * 0.18,
            delay: random(index + 307) * 0.06,
        };
    });

    // Bound the canvas resolution even in a large or high-density full-screen window.
    const density = Math.min(window.devicePixelRatio || 1, 2,
        Math.sqrt(4000000 / (width * height)));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    canvas.className = "heart-transition-canvas";
    canvas.setAttribute("aria-hidden", "true");
    context.scale(density, density);

    function heart(w, h, expansion) {
        context.save();
        context.scale(w * expansion, h * expansion);
        context.translate(-0.5, -0.5);
        context.beginPath();
        context.moveTo(0.5, 0.16);
        context.bezierCurveTo(0.35, -0.04, 0, 0, 0, 0.3);
        context.bezierCurveTo(0, 0.55, 0.25, 0.74, 0.5, 1);
        context.bezierCurveTo(0.75, 0.74, 1, 0.55, 1, 0.3);
        context.bezierCurveTo(1, 0, 0.65, -0.04, 0.5, 0.16);
        context.closePath();
        context.restore();
        context.clip();
    }

    function draw(progress) {
        context.clearRect(0, 0, width, height);
        const assembling = progress >= 0.5;
        const image = assembling ? target : source;
        // Turn each heart edge-on at the moment its photo texture changes.
        const flip = Math.abs(Math.cos(Math.PI * clamp((progress - 0.42) / 0.16)));
        const shape = assembling ? 1 - ease(clamp((progress - 0.86) / 0.14))
            : ease(clamp(progress / 0.16));
        const expansion = mix(3.6, 1, shape);

        pieces.forEach((piece) => {
            const out = easeOut(clamp((progress - piece.delay) / (0.44 - piece.delay)));
            const back = ease(clamp((progress - 0.56 - piece.delay) / (0.44 - piece.delay)));
            const x = assembling ? mix(piece.x, to.x + piece.u * to.width, back)
                : mix(from.x + piece.u * from.width, piece.x, out);
            const y = assembling ? mix(piece.y, to.y + piece.v * to.height, back)
                : mix(from.y + piece.v * from.height, piece.y, out);
            const w = mix(from.width, to.width, assembling ? back : 0) / columns;
            const h = mix(from.height, to.height, assembling ? back : 0) / rows;
            const scatter = assembling ? 1 - back : out;
            const scale = mix(1, piece.scale, scatter);

            context.save();
            context.translate(x, y);
            context.rotate(piece.rotation * scatter);
            context.scale(scale * flip, scale);
            // The first and last frames are seamless rectangles. Between them,
            // shrink the heart mask inside each fragment and reopen it on arrival.
            context.beginPath();
            context.rect(-w / 2, -h / 2, w, h);
            context.clip();
            heart(w, h, expansion);
            context.drawImage(image,
                piece.col * image.naturalWidth / columns,
                piece.row * image.naturalHeight / rows,
                image.naturalWidth / columns, image.naturalHeight / rows,
                -w / 2, -h / 2, w, h);
            // Match the buttons while scattered; reveal the photo as hearts rejoin.
            if (shape > 0) {
                context.fillStyle = heartColor;
                context.globalAlpha = shape;
                context.fillRect(-w / 2, -h / 2, w, h);
            }
            context.restore();
        });
    }

    let frame;
    let finish;
    const stop = () => finish?.();
    const onVisibility = () => { if (document.hidden) stop(); };
    try {
        // Paint the intact source before hiding the real photo.
        draw(0);
        container.appendChild(canvas);
        source.classList.add("heart-transition-source");
        await new Promise((resolve, reject) => {
            finish = resolve;
            let start;
            const tick = (now) => {
                start ??= now;
                const progress = Math.min((now - start) / 1680, 1);
                try {
                    draw(progress);
                } catch (error) {
                    reject(error);
                    return;
                }
                if (progress < 1) frame = requestAnimationFrame(tick);
                else resolve();
            };
            window.addEventListener("resize", stop);
            document.addEventListener("visibilitychange", onVisibility);
            motion.addEventListener("change", stop);
            frame = requestAnimationFrame(tick);
        });
    } finally {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", stop);
        document.removeEventListener("visibilitychange", onVisibility);
        motion.removeEventListener("change", stop);
        // Commit the next photo before removing the fragments, avoiding a flash.
        swap();
        source.classList.remove("heart-transition-source");
        canvas.remove();
    }
}
