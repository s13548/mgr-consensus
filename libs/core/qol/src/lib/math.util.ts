export function randomInt(minInclusive: number, maxInclusive: number): number {
  const multiplier = maxInclusive - minInclusive + 1;
  const randomPart = Math.random() * multiplier;
  return Math.floor(randomPart) + minInclusive;
}
