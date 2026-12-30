const PawMotion = (() => {
  const map = document.getElementById("paw-contact-map");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.width = 72;
  canvas.height = 66;
  const context = canvas.getContext("2d");
  const pixels = context?.createImageData(canvas.width, canvas.height);
  const artWidth = 1312;
  const artHeight = 1199;
  const displacementScale = 350;

  let contact = null;
  let frame = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function paintDisplacement(current) {
    // Red and green are the horizontal and vertical sampling offsets.
    const { data } = pixels;
    const { width, height } = canvas;
    const { x, y, radiusX, radiusY, dragX, dragY, strength } = current;
    const horizontal = (255 * artWidth) / displacementScale;
    const vertical = (255 * artHeight) / displacementScale;

    for (let row = 0; row < height; row++) {
      const dy = (row + 0.5) / height - y;
      const verticalFalloff = (dy / radiusY) ** 2;
      for (let col = 0; col < width; col++) {
        const dx = (col + 0.5) / width - x;
        const distance = verticalFalloff + (dx / radiusX) ** 2;
        const force = Math.max(0, 1 - distance) ** 2 * strength;
        const offset = (row * width + col) * 4;
        data[offset] = 128 + horizontal * (-dx * 0.66 - dragX) * force;
        data[offset + 1] = 128 + vertical * (dy * 0.94 - dragY) * force;
        data[offset + 3] = 255;
      }
    }

    context.putImageData(pixels, 0, 0);
    map.setAttribute("href", canvas.toDataURL());
  }

  function paintTouch(current) {
    const { art, x, y, radiusX, radiusY, dragX, dragY, strength } = current;
    const origin = `${x * 100}% ${y * 100}%`;
    const area = `ellipse ${radiusX * 100}% ${radiusY * 100}% at ${origin}`;
    const shiftX = dragX * strength * 100;
    const shiftY = (dragY + 0.017) * strength * 100;
    const stretch = 1 + 0.31 * strength;
    const squash = 1 - 0.42 * strength;
    art.style.setProperty("--paw-touch-area", area);
    art.style.setProperty("--paw-touch-origin", origin);
    art.style.setProperty("--paw-touch-transform", `translate(${shiftX}%, ${shiftY}%) scale(${stretch}, ${squash})`);
    current.button.classList.add("paw-touch-contact");
  }

  function clearContact() {
    if (!contact) return;
    clearTimeout(contact.releaseTimer);
    contact.button.classList.remove("paw-contact", "paw-touch-contact");
    contact = null;
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function animate(now) {
    frame = 0;
    if (!contact) return;

    const target = now < contact.liftAt ? contact.force : 0;
    const elapsed = Math.max(now - contact.lastFrame, 1);
    const frameTime = contact.isTouch ? elapsed : Math.min(elapsed, 40);
    const easing = 1 - Math.exp(-frameTime / (target ? 19 : 33));
    contact.lastFrame = now;
    contact.strength = reducedMotion.matches ? target : contact.strength + (target - contact.strength) * easing;

    if (!target && contact.strength < 0.025) {
      clearContact();
      return;
    }

    if (contact.isTouch) {
      paintTouch(contact);
    } else {
      paintDisplacement(contact);
      contact.button.classList.add("paw-contact");
    }
    if (contact.liftAt !== Infinity || Math.abs(target - contact.strength) > 0.015) requestFrame();
  }

  function touch(button, event, pressed) {
    const isTouch = event.pointerType === "touch" || event.pointerType === "pen";
    if (!isTouch && (!pixels || reducedMotion.matches)) return;
    const art = button.querySelector(".paw-art");
    const bounds = art.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const now = performance.now();
    const x = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    const y = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);

    if (contact?.button !== button || contact.isTouch !== isTouch) {
      clearContact();
      contact = { button, art, isTouch, x, y, lastFrame: now - 16, strength: 0 };
    }

    clearTimeout(contact.releaseTimer);
    const dragFactor = pressed ? 0.38 : 0.28;
    contact.dragX = clamp((x - contact.x) * dragFactor, -0.06, 0.06);
    contact.dragY = clamp((y - contact.y) * dragFactor, -0.06, 0.06);
    contact.x = x;
    contact.y = y;
    contact.radiusX = clamp(Math.max(15, event.width * 0.75 + 6) / bounds.width, 0.19, 0.48);
    contact.radiusY = clamp(Math.max(14, event.height * 0.75 + 6) / bounds.height, 0.19, 0.48);
    contact.force = pressed ? 0.62 + 0.45 * event.pressure : 0.34;
    contact.liftAt = pressed ? Infinity : now + 72;
    if (isTouch) {
      // Very brief taps must also produce a frame on touch browsers.
      contact.strength = Math.max(contact.strength, 0.5);
      paintTouch(contact);
    }
    requestFrame();
  }

  function release(grid, linger = 0) {
    if (!contact || !grid.contains(contact.button)) return;
    const hold = contact.isTouch && linger ? Math.max(linger, 95) : linger;
    const now = performance.now();
    contact.liftAt = Math.min(contact.liftAt, now + hold);
    if (contact.isTouch) {
      // Keep the resting appearance even if the browser throttles animation frames.
      const released = contact;
      clearTimeout(released.releaseTimer);
      released.releaseTimer = setTimeout(() => {
        if (contact === released) clearContact();
      }, Math.max(0, released.liftAt - now) + 140);
    }
    requestFrame();
  }

  return { touch, release };
})();
