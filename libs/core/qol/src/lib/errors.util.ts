export function doWithErrorHandling<T>(
  job: () => T,
  onError: (err: Error) => void
): T | null {
  try {
    return job();
  } catch (err) {
    onError(err as Error);
    return null;
  }
}
