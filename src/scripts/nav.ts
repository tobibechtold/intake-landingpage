// Native mobile menu; store download links are resolved in bootstrap.ts
// after the page campaign is known.
const initMenu = () => {
  const dialog = document.querySelector<HTMLDialogElement>('[data-nav-dialog]');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-nav-open]');
  if (!dialog || !openBtn) return;

  openBtn.addEventListener('click', () => {
    dialog.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
  });
  dialog.addEventListener('close', () => openBtn.setAttribute('aria-expanded', 'false'));
  matchMedia('(min-width: 1024px)').addEventListener('change', ({ matches }) => {
    if (matches && dialog.open) dialog.close();
  });

  for (const el of dialog.querySelectorAll('[data-nav-close]')) {
    el.addEventListener('click', () => dialog.close());
  }

  // Clicking the backdrop closes: a click on <dialog> itself lands outside the panel.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Any navigation from inside the drawer should not leave it open behind the new page
  // when the browser restores from bfcache.
  for (const link of dialog.querySelectorAll('a[href]')) {
    link.addEventListener('click', () => dialog.close());
  }
};

initMenu();
