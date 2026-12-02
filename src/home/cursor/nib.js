// The nib has a little weight: a spring pulls it toward the mouse and friction calms it. Mouse
// events arrive in coarse hops on a fast flick, and joining them straight gave the stroke sharp
// corners; carried momentum sweeps each turn into a curve, a hair behind the hand.
const NIB_PULL = 0.28;
const NIB_FRICTION = 0.58;
const NIB_MIN_STEP_PX = 0.5;

export function createNib() {
  let at = null;
  let aim = null;
  let velocity = { x: 0, y: 0 };
  let travelled = 0;

  return {
    get travelled() {
      return travelled;
    },
    aimAt(x, y) {
      aim = { x, y };
    },
    // A new stroke starts at the hand, not dragged across from where the last one dried.
    // Returns the stroke's first ink point.
    startAt(x, y, now) {
      at = { x, y };
      aim = { x, y };
      velocity = { x: 0, y: 0 };
      return { x, y, time: now, distance: travelled };
    },
    isChasing() {
      if (!at || !aim) return false;
      return Math.hypot(aim.x - at.x, aim.y - at.y) >= NIB_MIN_STEP_PX || Math.hypot(velocity.x, velocity.y) >= NIB_MIN_STEP_PX;
    },
    // One frame of chase; returns the new ink point, or null when the nib is already there.
    step(now) {
      if (!this.isChasing()) return null;
      velocity = {
        x: (velocity.x + (aim.x - at.x) * NIB_PULL) * NIB_FRICTION,
        y: (velocity.y + (aim.y - at.y) * NIB_PULL) * NIB_FRICTION,
      };
      const next = { x: at.x + velocity.x, y: at.y + velocity.y };
      travelled += Math.hypot(next.x - at.x, next.y - at.y);
      at = next;
      return { ...at, time: now, distance: travelled };
    },
  };
}
