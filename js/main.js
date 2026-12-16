import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { SplitText } from 'gsap/SplitText.js';
import Lenis from 'lenis';
import { createScene } from './scene.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

await Promise.race([
  Promise.all([
    document.fonts.load('700 1em "Inter Tight"'),
    document.fonts.load('300 1em "Inter Tight"'),
  ]),
  new Promise((resolve) => setTimeout(resolve, 2500)),
]);


let lenis = null;
let revealBranch = 'none';
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.85 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

let scene = null;
const canvas = document.querySelector('#gl');
try {
  scene = createScene(canvas, { reduced });
} catch (err) {
  console.warn('WebGL scene disabled:', err);
  canvas.remove();
}

/* Hero intro: chip drops in, "All-In" unblurs letter by letter, then the second n (the river) slides in */
/* deepSlice: false, or SplitText may clone .extra-n and leave its chars in the second copy */
const titleChars = new SplitText('.hero-title .line', { type: 'chars', deepSlice: false }).chars;
const extraChars = titleChars.filter((c) => c.closest('.extra-n'));
const baseChars = titleChars.filter((c) => !c.closest('.extra-n'));
/* The 4 s fallback in index.html may already have revealed the title: don't hide it again */
if (!reduced && root.classList.contains('js-loading')) {
  gsap.set(extraChars, { opacity: 0 });
  /* lazy: false renders the from-state now; GSAP would otherwise defer it to its next tick,
     and js-loading is removed below before that, so the title could flash fully visible */
  gsap.timeline({ delay: 0.15 })
    .add(scene ? scene.playIntro() : gsap.timeline(), 0)
    .from(baseChars, {
      opacity: 0,
      filter: 'blur(18px)',
      yPercent: 18,
      duration: 1.4,
      ease: 'power3.out',
      stagger: { each: 0.045, from: 'center' },
      clearProps: 'filter',
      lazy: false,
    }, 0.35)
    .from('[data-intro]', {
      opacity: 0,
      filter: 'blur(8px)',
      y: 14,
      duration: 1.1,
      ease: 'power2.out',
      stagger: 0.08,
      clearProps: 'filter',
      lazy: false,
    }, 1.0)
    .fromTo(extraChars,
      { opacity: 0, filter: 'blur(14px)', xPercent: -40 },
      { opacity: 1, filter: 'blur(0px)', xPercent: 0, duration: 1, ease: 'power3.out', stagger: 0.06, clearProps: 'filter' },
      1.3);
}
root.classList.remove('js-loading');

if (!reduced) {
  /* Hero scroll-out: "All" and "Inn" close the gap once the chip leaves, then the title blurs away */
  const heroTitle = document.querySelector('.hero-title');
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 15%', scrub: true, invalidateOnRefresh: true } })
    .to('.hero-title .name', { '--close': 1, duration: 0.4, ease: 'power2.inOut' }, 0)
    .to('.hero-title .line', {
      y: () => -0.18 * heroTitle.offsetHeight,
      scale: 1.04,
      filter: 'blur(14px)',
      opacity: 0,
      duration: 0.65,
      ease: 'none',
    }, 0.35);
  gsap.to('.hero-foot', {
    opacity: 0,
    filter: 'blur(8px)',
    y: -20,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: '8% top', end: '45% top', scrub: true },
  });

  /* Scrubbed blur in → hold → blur out. On narrow screens the exit is tied to the block's bottom edge,
     so it only fades once it has nearly scrolled off the top. gsap.matchMedia rebuilds them if the width
     crosses 760px after load (rotation, an in-app browser settling, zoom) */
  const reveals = [...document.querySelectorAll('[data-reveal]')].map((el) => ({
    el,
    targets: el.dataset.reveal === 'words' ? new SplitText(el, { type: 'words' }).words : [el],
  }));
  const revealHidden = { opacity: 0, filter: 'blur(16px)', y: 32 };
  const revealShown = { opacity: 1, filter: 'blur(0px)', y: 0 };
  const revealEnter = { ...revealShown, duration: 1, ease: 'power2.out', stagger: { amount: 0.4 } };
  const revealExit = { opacity: 0, filter: 'blur(12px)', y: -28, duration: 1, ease: 'power2.in', stagger: { amount: 0.25 } };
  gsap.matchMedia()
    .add('(max-width: 760px)', () => {
      revealBranch = 'narrow';
      for (const { el, targets } of reveals) {
        gsap.fromTo(targets, revealHidden, { ...revealEnter, scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 60%', scrub: true } });
        gsap.fromTo(targets, revealShown, { ...revealExit, immediateRender: false, scrollTrigger: { trigger: el, start: 'bottom 22%', end: 'bottom 6%', scrub: true } });
      }
    })
    .add('not all and (max-width: 760px)', () => {
      revealBranch = 'wide';
      for (const { el, targets } of reveals) {
        gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 92%', end: 'bottom 8%', scrub: true } })
          .fromTo(targets, revealHidden, revealEnter)
          .to({}, { duration: 1.3 })
          .to(targets, revealExit);
      }
    });

  /* Marquee rows drift in opposite directions */
  const marquee = { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true };
  gsap.fromTo('.marquee-track.big', { xPercent: 2 }, { xPercent: -42, ease: 'none', scrollTrigger: marquee });
  gsap.fromTo('.marquee-track.small', { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: marquee });

  /* Last screen: time-based, so it doesn't depend on scroll room below */
  const finalEls = [
    ...new SplitText('.join h2', { type: 'words' }).words,
    ...document.querySelectorAll('[data-final]'),
  ];
  const hidden = { opacity: 0, filter: 'blur(14px)', y: 24 };
  gsap.set(finalEls, hidden);
  ScrollTrigger.create({
    trigger: '.join',
    start: 'top 60%',
    onEnter: () => gsap.to(finalEls, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.07, overwrite: true }),
    onLeaveBack: () => gsap.to(finalEls, { ...hidden, duration: 0.6, ease: 'power2.in', stagger: 0.03, overwrite: true }),
  });
}

/* Anchor links: centre tall sections in the viewport */
function goTo(id, immediate = false) {
  const target = document.getElementById(id.slice(1));
  if (!target) return false;
  const r = target.getBoundingClientRect();
  const y = id === '#top' ? 0 : r.top + window.scrollY + Math.max(0, (r.height - window.innerHeight) / 2);
  if (lenis) lenis.scrollTo(y, immediate ? { immediate: true } : { duration: 1.8 });
  else window.scrollTo({ top: y, behavior: reduced || immediate ? 'auto' : 'smooth' });
  /* Move keyboard focus along, so the next Tab continues inside the section */
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  return true;
}
for (const a of document.querySelectorAll('a[href^="#"]:not(.skip)')) {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id !== '#' && goTo(id)) e.preventDefault();
  });
}

if (scene) ScrollTrigger.addEventListener('refresh', scene.layout);
ScrollTrigger.refresh();

/* Arriving from another page with a hash (e.g. pokerhaende.html → ./#mitmachen): the scrollTo(0, 0) above undid the jump */
if (location.hash.length > 1) goTo(location.hash, true);


/* Temporary: ?debug shows viewport and trigger values, to diagnose the early text fade-out on one iPhone */
if (new URLSearchParams(location.search).has('debug')) {
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:6px 8px;font:11px/1.35 monospace;color:#fff;background:rgba(0,0,0,.8);border-radius:6px;pointer-events:none';
  document.body.append(box);
  const show = () => {
    const vv = window.visualViewport;
    const st = ScrollTrigger.getAll().filter((t) => t.trigger?.hasAttribute?.('data-reveal'));
    const fmt = (t) => (t ? `${Math.round(t.start)}–${Math.round(t.end)}` : '-');
    box.textContent = [
      `inner ${innerWidth}×${innerHeight}  vv ${vv ? `${Math.round(vv.width)}×${Math.round(vv.height)} @${vv.scale.toFixed(2)}` : '-'}`,
      `doc ${document.documentElement.clientWidth}×${document.documentElement.clientHeight}  dpr ${devicePixelRatio}`,
      `branch ${revealBranch}  reduced ${reduced}  scrollY ${Math.round(scrollY)}`,
      `reveal#1 ${fmt(st[0])}  #2 ${fmt(st[1])}`,
      navigator.userAgent.slice(0, 120),
    ].join('\n');
  };
  show();
  window.addEventListener('scroll', show, { passive: true });
  window.addEventListener('resize', show);
  ScrollTrigger.addEventListener('refresh', show);
}
