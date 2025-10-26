export function createArray(length: number): number[] {
  return Array.from({ length }, (_, i) => i + 1);
}

export function mapGetOrDefault<K, V>(
  map: ReadonlyMap<K, V>,
  key: K,
  defaultValue: V
): V {
  const value = map.get(key);
  if (value === undefined) {
    return defaultValue;
  }
  return value;
}

export function recordGetOrDefault<K extends PropertyKey, V>(
  record: Readonly<Record<K, V>>,
  key: K,
  defaultValue: V
): V {
  const value = record[key];
  if (value === undefined) {
    return defaultValue;
  }
  return value;
}
