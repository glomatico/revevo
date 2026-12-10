export type Fact = [label: string, value: string | number | boolean | null | undefined];

export function durationLabel(milliseconds: number) {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return;
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const secondsPart = String(seconds % 60).padStart(2, '0');
  if (minutes < 60) return `${minutes}:${secondsPart}`;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${secondsPart}`;
}

export function dateLabel(value?: string | null) {
  if (!value) return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) {
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
}

export function webLink(value?: string | null): value is string {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}
