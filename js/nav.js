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
