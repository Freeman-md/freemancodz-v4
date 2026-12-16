export function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function during(progress: number, start: number, end: number) {
  const phase = clamp((progress - start) / (end - start));

  return phase * phase * (3 - 2 * phase);
}
