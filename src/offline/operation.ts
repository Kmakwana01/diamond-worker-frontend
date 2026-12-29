export type OperationResult =
  | { saved: false; error: unknown }
  | { saved: true; followUpError?: unknown; refreshError?: unknown };

// A committed write must never be reported as a failed write because a later
// refresh or native cleanup failed. Retrying those stages must not replay it.
export async function performOperation(
  write: () => Promise<void>,
  committed: () => void,
  refresh: () => Promise<void>,
  followUp?: () => Promise<void>,
): Promise<OperationResult> {
  try {
    await write();
  } catch (error) {
    return { saved: false, error };
  }
  let followUpError: unknown;
  try {
    committed();
    await followUp?.();
  } catch (error) {
    followUpError = error;
  }
  try {
    await refresh();
    return { saved: true, followUpError };
  } catch (refreshError) {
    return { saved: true, followUpError, refreshError };
  }
}
