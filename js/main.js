import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { SplitText } from 'gsap/SplitText.js';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* three.js is by far the largest download, so the scene loads on its own and nothing waits for it */
const sceneModule = import('./scene.js').catch((err) => {
  console.warn('WebGL scene failed to load:', err);
  return null;
});

await Promise.race([
  Promise.all([
    document.fonts.load('700 1em "Inter Tight"'),
    document.fonts.load('300 1em "Inter Tight"'),
  ]),
  new Promise((resolve) => setTimeout(resolve, 2500)),
]);


let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.85 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

const canvas = document.querySelector('#gl');
function startScene(module) {
  try {
    const scene = module.createScene(canvas, { reduced });
    ScrollTrigger.addEventListener('refresh', scene.layout);
    playWarm(gsap.timeline({ paused: true, delay: 0.15 }).add(scene.playIntro(), 0));
  } catch (err) {
    console.warn('WebGL scene disabled:', err);
    canvas.remove();
  }
}

/* The first frames stall on shader and texture upload; with lagSmoothing off the intro would skip ahead by that time */
function playWarm(tl) {
  let warmupFrames = 0;
  gsap.ticker.add(function start() {
    if (++warmupFrames < 3) return;
    gsap.ticker.remove(start);
    tl.play();
  });
}

/* The title animates in CSS (style.css) from the first paint; the chip drops in whenever the scene is ready */
sceneModule.then(startScene);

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
      for (const { el, targets } of reveals) {
        gsap.fromTo(targets, revealHidden, { ...revealEnter, scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 60%', scrub: true } });
        gsap.fromTo(targets, revealShown, { ...revealExit, immediateRender: false, scrollTrigger: { trigger: el, start: 'bottom 22%', end: 'bottom 6%', scrub: true } });
      }
    })
    .add('not all and (max-width: 760px)', () => {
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

ScrollTrigger.refresh();

/* Re-measure when the page height changes without a resize event (late font swap, a browser's own
   text zoom such as Vivaldi on iOS): stale trigger positions fire early, more so further down */
let lastHeight = document.body.offsetHeight;
let refreshTimer = 0;
new ResizeObserver(() => {
  const h = document.body.offsetHeight;
  if (h === lastHeight) return;
  lastHeight = h;
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
}).observe(document.body);
document.fonts.ready.then(() => ScrollTrigger.refresh());

/* Arriving from another page with a hash (e.g. pokerhaende.html → ./#mitmachen): centre the section like a click does */
if (location.hash.length > 1) goTo(location.hash, true);
