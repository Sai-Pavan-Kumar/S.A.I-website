// A click is the pen touching paper: a dot of ink lands at the nib, and a thin ring of wet ink
// spreads out from it and dries. Kept short so a quick double click never stacks into a blot.
export const TAP_LIFETIME_MS = 520;
const DOT_RADIUS_PX = 5;
const RING_REACH_PX = 26;

const easeOut = (t) => 1 - (1 - t) ** 3;

export function drawTaps(context, taps, now) {
  for (const tap of taps) {
    const progress = (now - tap.time) / TAP_LIFETIME_MS;
    if (progress >= 1) continue;
    const spread = easeOut(progress);
    context.fillStyle = tap.colour;
    context.strokeStyle = tap.colour;

    // The dot lands at once and soaks in during the second half.
    context.globalAlpha = progress < 0.5 ? 1 : 2 - progress * 2;
    context.beginPath();
    context.arc(tap.x, tap.y, DOT_RADIUS_PX * Math.min(1, progress * 6), 0, Math.PI * 2);
    context.fill();

    context.globalAlpha = 1 - spread;
    context.lineWidth = 3 * (1 - spread) + 0.5;
    context.beginPath();
    context.arc(tap.x, tap.y, DOT_RADIUS_PX + RING_REACH_PX * spread, 0, Math.PI * 2);
    context.stroke();
  }
  context.globalAlpha = 1;
}
