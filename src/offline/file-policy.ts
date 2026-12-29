export const BACKUP_BYTE_LIMIT = 64_000_000;
export const RECOVERY_COPIES = 2;
export function utf8Size(text: string) {
  let bytes = 0;
  for (const char of text) {
    const n = char.codePointAt(0)!;
    bytes += n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4;
    if (bytes >= BACKUP_BYTE_LIMIT) return bytes;
  }
  return bytes;
}
export function checkBackupSize(size: number) {
  if (!Number.isSafeInteger(size) || size < 0 || size >= BACKUP_BYTE_LIMIT)
    throw Error(
      "Backup is too large or its size cannot be verified. Limit: 64 MB.",
    );
}
export function recoveryOrder<T extends { name: string; stamp: number }>(
  files: T[],
) {
  return [...files].sort(
    (a, b) => b.stamp - a.stamp || b.name.localeCompare(a.name),
  );
}
