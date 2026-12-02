import { useEffect, useRef } from 'react';
import { MARK } from '../brand';
import { FULL_MOTION } from '../motion';
import { drawTaps, TAP_LIFETIME_MS } from './inkTap';
import { createNib } from './nib';
import './cursor.css';

// The trail walks the four mark colours in order, so a long stroke reads as the logo drawn by hand.
// Each circle's mid tone: the deep ends alone are so dark that hand-offs between them turn murky.
const TRAIL_COLOURS = MARK.circles.map((circle) => rgbToOklab(midTone(circle.from, circle.to)));
const COLOUR_SPAN_PX = 220; // Distance the pen travels from one colour to the next.
const LIFETIME_MS = 650; // Long enough to read the gesture, short enough not to cover the copy.
const MAX_WIDTH_PX = 14;
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function midTone(fromHex, toHex) {
  const from = hexToRgb(fromHex);
  const to = hexToRgb(toHex);
  return from.map((channel, i) => (channel + to[i]) / 2);
}

function toLinear(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

// OKLab (Björn Ottosson's perceptual colour space) is used so a blend between two colours only
// ever contains those two: plain RGB dips green-to-orange into brown, and walking the hue wheel
// sneaks in purples and yellow-greens that are not in the mark.
function rgbToOklab(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

// Eased so each colour lingers at its own stretch before melting into the next one.
const smoothstep = (t) => t * t * (3 - 2 * t);

function colourAt(distance) {
  const position = (distance / COLOUR_SPAN_PX) % TRAIL_COLOURS.length;
  const index = Math.floor(position);
  const from = TRAIL_COLOURS[index];
  const to = TRAIL_COLOURS[(index + 1) % TRAIL_COLOURS.length];
  const mix = smoothstep(position - index);
  const [l, a, b] = from.map((value, i) => value + (to[i] - value) * mix);
  return `oklab(${l.toFixed(4)} ${a.toFixed(4)} ${b.toFixed(4)})`;
}

const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Pieces are fully opaque and run midpoint to midpoint through each sample, so the round joins
// overlap invisibly (translucent pieces would stack into darker dots) and the line stays a smooth curve.
// The tail dries by thinning out, not by going see-through.
function drawTrail(context, points, now) {
  for (let i = 1; i < points.length - 1; i += 1) {
    const life = 1 - (now - points[i].time) / LIFETIME_MS;
    if (life <= 0) continue;
    const start = i === 1 ? points[0] : midpoint(points[i - 1], points[i]);
    const end = midpoint(points[i], points[i + 1]);
    context.strokeStyle = colourAt(points[i].distance);
    context.lineWidth = MAX_WIDTH_PX * life;
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.quadraticCurveTo(points[i].x, points[i].y, end.x, end.y);
    context.stroke();
  }
}

export default function MarkerTrail() {
  const canvasRef = useRef(null);

  useEffect(() => {
    // Touch screens have no hover, and a trail under a finger hides what the finger is pressing.
    if (!window.matchMedia(FINE_POINTER).matches || !window.matchMedia(FULL_MOTION).matches) return undefined;

    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    let [points, taps, frame] = [[], [], 0];
    const nib = createNib();

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.lineCap = 'round';
      context.lineJoin = 'round';
    };

    // Draws only while ink is still drying, so an idle page costs zero frames.
    const tick = () => {
      const now = performance.now();
      const ink = nib.step(now);
      if (ink) points.push(ink);
      points = points.filter((point) => now - point.time < LIFETIME_MS);
      taps = taps.filter((tap) => now - tap.time < TAP_LIFETIME_MS);
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      drawTrail(context, points, now);
      drawTaps(context, taps, now);
      frame = points.length || taps.length || nib.isChasing() ? requestAnimationFrame(tick) : 0;
    };

    const onMove = (event) => {
      if (points.length) nib.aimAt(event.clientX, event.clientY);
      else points.push(nib.startAt(event.clientX, event.clientY, performance.now()));
      frame ||= requestAnimationFrame(tick);
    };

    // Same colour the trail is on at this moment, so the tap reads as the same pen.
    const onDown = (event) => {
      taps.push({ x: event.clientX, y: event.clientY, time: performance.now(), colour: colourAt(nib.travelled) });
      frame ||= requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <canvas ref={canvasRef} className="marker-trail" aria-hidden="true" />;
}
