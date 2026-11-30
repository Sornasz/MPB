const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_SHORT = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const DAYS = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];

export function parseDate(iso: string): Date {
  return new Date(iso);
}

export function padNo(n: number): string {
  return `No. ${String(n).padStart(3, '0')}`;
}

export function formatDayShort(iso: string): string {
  const d = parseDate(iso);
  return `${MONTHS_SHORT[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDayLong(iso: string): string {
  const d = parseDate(iso);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatDayFull(iso: string): string {
  const d = parseDate(iso);
  return `${DAYS[d.getDay()]} · ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatMonthYear(iso: string): string {
  const d = parseDate(iso);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatMonthKey(iso: string): string {
  const d = parseDate(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatTime(iso: string): string {
  const d = parseDate(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDateTimeChip(iso: string): string {
  return `${formatDayLong(iso).replace(',', '')} · ${formatTime(iso)}`.replace(
    /^([A-Z]{3}) (\d{1,2}) (\d{4})/,
    (_, m, day, y) => `${m} ${String(day).padStart(2, '0')}, ${y}`,
  );
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysBetween(later: Date, earlier: Date): number {
  const a = startOfDay(later).getTime();
  const b = startOfDay(earlier).getTime();
  return Math.round((a - b) / 86_400_000);
}

export function plural(n: number, one: string, many: string): string {
  return n === 1 ? `${n} ${one}` : `${n} ${many}`;
}

export function entryHasText(title: string, content: string): boolean {
  return title.trim().length > 0 || content.trim().length > 0;
}

export function titleFrom(title: string, content: string): string {
  const t = title.trim();
  if (t) return t;
  const line = content.trim().split(/\n/)[0]?.trim() ?? '';
  return line || 'Untitled';
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
