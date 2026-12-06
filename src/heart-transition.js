// Render real photo fragments, rather than laying decorative hearts over a fade.
window.heartShatter = async function (container, source, target, swap, direction = 1) {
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

    // Cap resolution to keep the moving fragments light on mobile.
    const density = Math.min(window.devicePixelRatio || 1, 2);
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
};
