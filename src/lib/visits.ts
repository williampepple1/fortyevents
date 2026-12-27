import { calendarDate } from './dates';

export const visitRanges = ['daily', 'weekly', 'monthly', 'yearly'] as const;
export type VisitRange = typeof visitRanges[number];
export type VisitRow = { sk: string; count: number };
export type VisitPoint = { label: string; count: number };

const rangeCopy: Record<VisitRange, { title: string; note: string; span: number }> = {
  daily: { title: 'Last 90 days', note: 'Last 90 days · consented visits', span: 90 },
  weekly: { title: 'Last 52 weeks', note: 'Last 52 weeks · consented visits', span: 52 },
  monthly: { title: 'Last 24 months', note: 'Last 24 months · consented visits', span: 24 },
  yearly: { title: 'Yearly records', note: 'Yearly records · consented visits', span: 5 },
};

export function visitRangeCopy(range: VisitRange) {
  return rangeCopy[range];
}

function utcDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function isoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number) {
  const date = utcDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

export function isoWeek(iso: string) {
  const date = utcDate(iso);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function visitPeriodKeys(path: string, value: Date | string = new Date()) {
  const date = typeof value === 'string' ? value : calendarDate(value);
  return {
    day: `${date}#${path}`,
    week: `W#${isoWeek(date)}#${path}`,
    month: `M#${date.slice(0, 7)}#${path}`,
    year: `Y#${date.slice(0, 4)}#${path}`,
  };
}

export function dailyVisitMap(rows: VisitRow[]) {
  const daily = new Map<string, number>();
  for (const row of rows) {
    const match = /^(\d{4}-\d{2}-\d{2})#/.exec(row.sk);
    if (!match) continue;
    daily.set(match[1], (daily.get(match[1]) || 0) + Number(row.count || 0));
  }
  return daily;
}

function sumBetween(daily: Map<string, number>, start: string, end: string) {
  let total = 0;
  for (const [date, count] of daily) if (date >= start && date <= end) total += count;
  return total;
}

export function visitSeries(rows: VisitRow[], range: VisitRange, today = calendarDate()): VisitPoint[] {
  const daily = dailyVisitMap(rows);
  if (range === 'daily') {
    return Array.from({ length: 90 }, (_, index) => {
      const label = addDays(today, index - 89);
      return { label, count: daily.get(label) || 0 };
    });
  }
  if (range === 'weekly') {
    const currentWeekStart = addDays(today, -((utcDate(today).getUTCDay() || 7) - 1));
    return Array.from({ length: 52 }, (_, index) => {
      const start = addDays(currentWeekStart, (index - 51) * 7);
      const end = addDays(start, 6);
      return { label: isoWeek(start), count: sumBetween(daily, start, end > today ? today : end) };
    });
  }
  if (range === 'monthly') {
    const [year, month] = today.split('-').map(Number);
    return Array.from({ length: 24 }, (_, index) => {
      const date = new Date(Date.UTC(year, month - 24 + index, 1));
      const label = date.toISOString().slice(0, 7);
      return { label, count: [...daily.entries()].filter(([day]) => day.startsWith(label)).reduce((sum, [, count]) => sum + count, 0) };
    });
  }
  const currentYear = Number(today.slice(0, 4));
  return Array.from({ length: 5 }, (_, index) => {
    const label = String(currentYear - 4 + index);
    return { label, count: [...daily.entries()].filter(([day]) => day.startsWith(label)).reduce((sum, [, count]) => sum + count, 0) };
  });
}

export function visitTotals(rows: VisitRow[], today = calendarDate()) {
  const daily = dailyVisitMap(rows);
  const weekStart = addDays(today, -((utcDate(today).getUTCDay() || 7) - 1));
  return {
    week: sumBetween(daily, weekStart, today),
    month: sumBetween(daily, today.slice(0, 7) + '-01', today),
    year: sumBetween(daily, today.slice(0, 4) + '-01-01', today),
  };
}

export function visitPages(rows: VisitRow[], range: VisitRange, today = calendarDate()) {
  const series = visitSeries(rows, range, today);
  const start = range === 'daily' ? series[0]?.label
    : range === 'weekly' ? addDays(today, -((utcDate(today).getUTCDay() || 7) - 1) - 51 * 7)
    : range === 'monthly' ? series[0]?.label + '-01'
    : series[0]?.label + '-01-01';
  const pages = new Map<string, number>();
  for (const row of rows) {
    const match = /^(\d{4}-\d{2}-\d{2})#(.+)$/.exec(row.sk);
    if (!match || !start || match[1] < start || match[1] > today) continue;
    pages.set(match[2], (pages.get(match[2]) || 0) + Number(row.count || 0));
  }
  return ['/', '/portfolio', '/privacy'].map(path => ({ path, count: pages.get(path) || 0 }));
}
