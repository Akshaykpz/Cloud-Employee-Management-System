export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export const startOfDay = (value = new Date()) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const endOfDay = (value = new Date()) => {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
};

export const addDays = (value, days) => new Date(startOfDay(value).getTime() + days * MS_PER_DAY);

export const formatMonth = (value = new Date()) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export const parseMonthRange = (month = formatMonth()) => {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new Error('Month must use YYYY-MM format');
  }

  const [year, monthNumber] = month.split('-').map(Number);
  const start = new Date(year, monthNumber - 1, 1);
  const end = new Date(year, monthNumber, 1);
  return { start, end, year, monthIndex: monthNumber - 1, month };
};

export const inclusiveDays = (startDate, endDate) => {
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);
  if (end < start) return 0;
  return Math.floor((end - start) / MS_PER_DAY) + 1;
};

export const weekdaysBetween = (startDate, endDate) => {
  let count = 0;
  for (let date = startOfDay(startDate); date <= startOfDay(endDate); date = addDays(date, 1)) {
    const day = date.getDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
};

export const weekdaysInMonth = (month, capAtToday = false) => {
  const { start, end } = parseMonthRange(month);
  const today = startOfDay();
  const rangeEnd = capAtToday && today < end ? today : addDays(end, -1);
  return weekdaysBetween(start, rangeEnd);
};

export const overlapDays = (rangeStart, rangeEnd, monthStart, monthEnd) => {
  const start = startOfDay(Math.max(startOfDay(rangeStart).getTime(), startOfDay(monthStart).getTime()));
  const end = startOfDay(Math.min(startOfDay(rangeEnd).getTime(), addDays(monthEnd, -1).getTime()));
  return inclusiveDays(start, end);
};

export const isLateCheckIn = (date, lateHour = 9, lateMinute = 30) => {
  const checkIn = new Date(date);
  const threshold = new Date(checkIn);
  threshold.setHours(lateHour, lateMinute, 0, 0);
  return checkIn > threshold;
};
