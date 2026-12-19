export type TransferProgress = { state: string; received: number; total: number };
export function downloadProgress(downloads: TransferProgress[]): { count: number; percent: number | null } {
  const active = downloads.filter(item => item.state === 'progressing');
  if (!active.length || active.some(item => !Number.isFinite(item.total) || item.total <= 0)) return { count: active.length, percent: null };
  const total = active.reduce((sum, item) => sum + item.total, 0);
  const received = active.reduce((sum, item) => sum + Math.max(0, Number.isFinite(item.received) ? item.received : 0), 0);
  return { count: active.length, percent: Math.min(100, Math.round(received * 100 / total)) };
}
