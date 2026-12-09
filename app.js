(() => {
  const canvas = document.querySelector('canvas[data-water-image]');
  const button = document.getElementById('motion');
  if (!canvas || !button) return;

  const image = document.getElementById(canvas.dataset.waterImage);
  const texture = document.createElement('canvas');
  const source = texture.getContext('2d');
  const water = canvas.getContext('2d', { alpha: false });
  if (!image || !source || !water || !('ResizeObserver' in window) ||
      !('IntersectionObserver' in window)) return;

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionPreference.matches;
  let visible = false;
  let ready = false;
  let horizon = 0;
  let frame = 0;
  let previous = 0;
  let elapsed = 0;

  // Shift narrow bands below the horizon to animate the reflections.
  function draw() {
    const { width, height } = canvas;
    water.drawImage(texture, 0, 0);
    for (let y = horizon; y < height; y += 3) {
      const depth = (y - horizon) / (height - horizon);
      const fade = Math.min(1, depth / 0.045);
      const phase = Math.pow(depth, 0.64) * 42;
      const amplitude = fade * (2.8 + Math.pow(depth, 0.8) * 11);
      const swell = Math.sin(phase - elapsed * 1.7);
      const ripple = Math.sin(phase * 0.53 + elapsed * 0.85);
      const dx = (swell + ripple * 0.4) * amplitude;
      const dy = Math.sin(phase * 0.78 - elapsed * 1.25) * fade * (1.1 + depth * 4.2);
      const band = Math.min(3, height - y);
      const sampleY = Math.max(horizon, Math.min(height - band, y + dy));
      water.drawImage(texture, 0, sampleY, width, band,
        dx - amplitude * 1.5, y, width + amplitude * 3, band);
    }
  }

  function tick(now) {
    if (!previous || now - previous >= 1000 / 30) {
      if (previous) elapsed += Math.min(now - previous, 100) * 0.00065;
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    cancelAnimationFrame(frame);
    previous = 0;
    button.textContent = paused ? 'Play water' : 'Pause water';
    button.setAttribute('aria-pressed', String(paused));
    if (ready && visible && !paused && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    const { clientWidth, clientHeight, naturalWidth, naturalHeight } = image;
    if (!naturalWidth || !clientWidth || !clientHeight) return;
    const density = Math.min(window.devicePixelRatio || 1, 1.5, 1400 / clientWidth);
    const width = Math.max(1, Math.round(clientWidth * density));
    const height = Math.max(1, Math.round(clientHeight * density));
    canvas.width = texture.width = width;
    canvas.height = texture.height = height;

    // Match object-fit: cover and the vertical crop used by the static image.
    const scale = Math.max(width / naturalWidth, height / naturalHeight);
    const imageWidth = naturalWidth * scale;
    const imageHeight = naturalHeight * scale;
    const x = (width - imageWidth) / 2;
    const y = (height - imageHeight) * Number(canvas.dataset.positionY);
    horizon = Math.max(0, Math.min(height, Math.round(y + imageHeight * Number(canvas.dataset.horizon))));
    source.drawImage(image, x, y, imageWidth, imageHeight);
    water.drawImage(texture, 0, 0);
    ready = true;
    canvas.classList.add('is-ready');
    button.hidden = false;
    updatePlayback();
  }

  button.addEventListener('click', () => {
    paused = !paused;
    updatePlayback();
  });
  motionPreference.addEventListener('change', event => {
    paused = event.matches;
    updatePlayback();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(image);
  new ResizeObserver(resize).observe(image);
  document.addEventListener('visibilitychange', updatePlayback);
  image.addEventListener('load', resize);
  resize();
})();
