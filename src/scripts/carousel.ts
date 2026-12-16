/**
 * Prev/next controls for screenshots and reviews.
 *
 * The row itself is CSS scroll-snap and works without this — touch, trackpad and
 * shift+wheel all scroll it natively. This only adds the desktop affordance that
 * disappeared with embla, at a fraction of its 23 KB.
 *
 * Buttons are hidden until this runs, so they never appear as dead controls.
 */
const init = () => {
  for (const root of document.querySelectorAll<HTMLElement>('[data-carousel]')) {
    const track = root.querySelector<HTMLElement>('[data-carousel-track]');
    const prev = root.querySelector<HTMLButtonElement>('[data-carousel-prev]');
    const next = root.querySelector<HTMLButtonElement>('[data-carousel-next]');
    if (!track || !prev || !next) continue;

    // Scroll by one visible item rather than a fixed pixel amount, so the step keeps
    // matching the responsive basis (85% → 1/2 → 1/3 → 1/4).
    const step = () => track.firstElementChild?.getBoundingClientRect().width ?? track.clientWidth;

    const sync = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft >= max - 1;
    };

    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    track.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      track.scrollBy({ left: event.key === 'ArrowLeft' ? -step() : step(), behavior });
    });
    new ResizeObserver(sync).observe(track);
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior }));
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);

    prev.hidden = false;
    next.hidden = false;
    sync();
  }
};

init();
