export const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const easeOutCubic = (value) => 1 - Math.pow(1 - value, 3);
