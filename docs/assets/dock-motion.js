// Run the same path backwards for ejection. Clear the rack before translating
// sideways and stop turning before the gold edge enters the reader.
export const clamp = (x) => Math.max(0, Math.min(1, x));
export function ease(x) {
  x = clamp(x);
  return x * x * x * (10 + x * (-15 + 6 * x));
}
export function dockPose(progress) {
  const lift = ease(progress / 0.27);
  const traverse = ease((progress - 0.15) / 0.39);
  const arc = Math.sin(traverse * Math.PI);
  const insert = ease((progress - 0.53) / 0.16);
  return {
    lift,
    traverse,
    arc,
    insert,
    side: ease((progress - 0.245) / 0.28),
    forward: ease((progress - 0.09) / 0.245),
    latch: Math.sin(clamp((progress - 0.67) / 0.067) * Math.PI),
    zoom: ease((progress - 0.51) / 0.25),
    enter: ease((progress - 0.82) / 0.18),
    step: progress < 0.67 ? -1 : Math.floor(8 * clamp((progress - 0.67) / 0.16)),
  };
}
