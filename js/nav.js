/* Header: frosted once the page has scrolled; menu toggle on mobile */
const nav = document.querySelector('.nav');
const btn = nav.querySelector('.menu-btn');

const setNav = () => nav.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', setNav, { passive: true });
setNav();

const setOpen = (open) => {
  nav.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
  btn.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
};
btn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
nav.querySelector('ul').addEventListener('click', (e) => {
  if (e.target.closest('a')) setOpen(false);
});
document.addEventListener('click', (e) => {
  if (nav.classList.contains('open') && !nav.contains(e.target)) setOpen(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !nav.classList.contains('open')) return;
  setOpen(false);
  btn.focus();
});
window.matchMedia('(min-width: 761px)').addEventListener('change', (e) => {
  if (e.matches) setOpen(false);
});

/* Chip-roll hover: an overlay in the hover colours, revealed behind a chip that rolls across (css/nav.css) */
for (const el of document.querySelectorAll('.btn, .nav a.pill')) {
  const fill = document.createElement('b');
  fill.className = 'roll-fill';
  fill.append(...[...el.childNodes].map((n) => n.cloneNode(true)));
  const chip = document.createElement('i');
  chip.className = 'roll-chip';
  const roll = document.createElement('i');
  roll.className = 'roll';
  roll.setAttribute('aria-hidden', 'true');
  roll.append(fill, chip);
  el.append(roll);
  el.classList.add('rolls');
  /* chip as tall as the button; one full pass turns it by distance / radius, so it rolls instead of sliding */
  const size = () => {
    const r = el.offsetHeight / 2;
    if (!r) return;
    el.style.setProperty('--r', `${r}px`);
    el.style.setProperty('--turn', `${((el.offsetWidth + 2 * r) / r).toFixed(2)}rad`);
  };
  size();
  el.addEventListener('pointerenter', size);
  el.addEventListener('focus', size);
}
