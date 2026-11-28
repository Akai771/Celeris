export function formatFileSize(size: number): string {
  if (size < 1024) return size + " B";
  if (size < 1024 ** 2) return (size / 1024).toFixed(1) + " KB";
  if (size < 1024 ** 3) return (size / 1024 ** 2).toFixed(1) + " MB";
  return (size / 1024 ** 3).toFixed(1) + " GB";
}

export function formatTimeLeft(ms: number): string {
  if (ms <= 0) return "expired";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}
