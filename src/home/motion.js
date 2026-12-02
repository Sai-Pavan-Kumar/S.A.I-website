import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
export const FULL_MOTION = '(prefers-reduced-motion: no-preference)';
export const WIDE_FULL_MOTION = '(prefers-reduced-motion: no-preference) and (min-width: 900px)';

// One scroll engine for the whole page: anything that moves the page goes through this instance,
// so a settle never fights the smooth scroll for control.
let lenis = null;

// How long the wheel must be quiet before a section may pull to its nearest stop.
const WHEEL_IDLE_MS = 140;

// Lenis gives the page its weighted, unhurried scroll; GSAP's ticker drives it so
// ScrollTrigger and the smooth scroll always agree about where the page is.
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia(REDUCED_MOTION).matches) return undefined;
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onClick = (event) => {
      const link = event.target.closest('a[href^="#"]');
      const target = link && document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target);
    };
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('click', onClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
    };
  }, []);
}

// When the wheel goes quiet, re-aim the glide that is already running at the nearest stop, so
// coasting and settling are one continuous motion instead of "stop, pause, then move again".
// `pickStop(target, current)` returns the page offset to rest on, or null when outside its section.
// Wheel only: touch keeps its native fling, which a pull would fight under the finger.
// Lenis is read when the wheel stops, not here, because sections set up before the page's
// smooth scroll exists.
export function settleOnStops(pickStop) {
  let timer = 0;
  const settle = () => {
    if (!lenis) return;
    const stop = pickStop(lenis.targetScroll, lenis.animatedScroll);
    if (stop !== null && Math.abs(stop - lenis.targetScroll) > 1) lenis.scrollTo(stop, { lerp: 0.075 });
  };
  const onWheel = () => {
    clearTimeout(timer);
    timer = setTimeout(settle, WHEEL_IDLE_MS);
  };
  window.addEventListener('wheel', onWheel, { passive: true });
  return () => {
    clearTimeout(timer);
    window.removeEventListener('wheel', onWheel);
  };
}

// Stopping the wheel inside a scroll-driven section froze it half-played: a circle half in
// view, a line half written. Once the reader pauses there, the page glides on to the nearest
// whole state instead. `stops()` gives page offsets; the first and last are the section's own
// edges, so scrolling in or out is never pulled back.
const PASSED_SLACK_PX = 48;

export function settleBetween(stops) {
  return settleOnStops((target, current) => {
    const points = stops();
    if (target <= points[0] || target >= points[points.length - 1]) return null;
    // Only stops the page has not passed yet, so the glide does not turn back on itself. A stop
    // it just coasted past by a hair still counts, or a short scroll would skip a whole step.
    const ahead = points.filter((point) =>
      target >= current ? point >= current - PASSED_SLACK_PX : point <= current + PASSED_SLACK_PX,
    );
    const choices = ahead.length ? ahead : points;
    return choices.reduce((best, point) => (Math.abs(point - target) < Math.abs(best - target) ? point : best));
  });
}

// Headings rise line by line out of a mask as they enter. SplitText re-splits on resize,
// and keeps the original text for screen readers.
export function riseOnEnter(element, { delay = 0, start = 'top 90%' } = {}) {
  return SplitText.create(element, {
    type: 'lines',
    mask: 'lines',
    autoSplit: true,
    onSplit: (self) =>
      gsap.from(self.lines, {
        yPercent: 110,
        duration: 1.1,
        delay,
        ease: 'power4.out',
        stagger: 0.09,
        scrollTrigger: { trigger: element, start, once: true },
      }),
  });
}

export { gsap, ScrollTrigger, SplitText };
