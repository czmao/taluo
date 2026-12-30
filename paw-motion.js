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

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function animate(now) {
    frame = 0;
    if (!contact) return;

    const target = now < contact.liftAt ? contact.force : 0;
    const elapsed = clamp(now - contact.lastFrame, 1, 40);
    const easing = 1 - Math.exp(-elapsed / (target ? 19 : 33));
    contact.lastFrame = now;
    contact.strength += (target - contact.strength) * easing;

    if (!target && contact.strength < 0.025) {
      contact.button.classList.remove("paw-contact");
      contact = null;
      return;
    }

    paintDisplacement(contact);
    contact.button.classList.add("paw-contact");
    if (contact.liftAt !== Infinity || Math.abs(target - contact.strength) > 0.015) requestFrame();
  }

  function touch(button, event, pressed) {
    if (!pixels || reducedMotion.matches) return;
    const bounds = button.querySelector(".paw-art").getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const now = performance.now();
    const x = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    const y = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);

    if (contact?.button !== button) {
      contact?.button.classList.remove("paw-contact");
      contact = { button, x, y, lastFrame: now - 16, strength: 0 };
    }

    const dragFactor = pressed ? 0.38 : 0.28;
    contact.dragX = clamp((x - contact.x) * dragFactor, -0.06, 0.06);
    contact.dragY = clamp((y - contact.y) * dragFactor, -0.06, 0.06);
    contact.x = x;
    contact.y = y;
    contact.radiusX = clamp(Math.max(15, event.width * 0.75 + 6) / bounds.width, 0.19, 0.48);
    contact.radiusY = clamp(Math.max(14, event.height * 0.75 + 6) / bounds.height, 0.19, 0.48);
    contact.force = pressed ? 0.62 + 0.45 * event.pressure : 0.34;
    contact.liftAt = pressed ? Infinity : now + 72;
    requestFrame();
  }

  function release(grid, linger = 0) {
    if (!contact || !grid.contains(contact.button)) return;
    contact.liftAt = Math.min(contact.liftAt, performance.now() + linger);
    requestFrame();
  }

  return { touch, release };
})();
