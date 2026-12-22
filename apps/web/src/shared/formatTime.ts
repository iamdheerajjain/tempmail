const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const fullFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function formatRelativeTime(isoDate: string, nowMs: number): string {
  const diffSeconds = Math.round((new Date(isoDate).getTime() - nowMs) / 1000);
  const abs = Math.abs(diffSeconds);

  if (abs < 45) return 'just now';
  if (abs < 3_600) return relativeFormatter.format(Math.round(diffSeconds / 60), 'minute');
  if (abs < 86_400) return relativeFormatter.format(Math.round(diffSeconds / 3_600), 'hour');
  return relativeFormatter.format(Math.round(diffSeconds / 86_400), 'day');
}

export function formatFullDateTime(isoDate: string): string {
  return fullFormatter.format(new Date(isoDate));
}
