export const BUSINESS_TIME_ZONE = 'Africa/Lagos';

export function calendarDate(value: Date | string = new Date()) {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function calendarMonth(value: Date | string = new Date()) {
  return calendarDate(value).slice(0, 7);
}
