import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subDays,
  subYears,
  getDaysInMonth,
  getDay,
  format,
} from "date-fns";

export function getYesterdayRange(): { start: Date; end: Date } {
  const yesterday = subDays(new Date(), 1);
  return {
    start: startOfDay(yesterday),
    end: endOfDay(yesterday),
  };
}

export function getThisWeekRange(): { start: Date; end: Date } {
  const now = new Date();
  return {
    start: startOfWeek(now, { weekStartsOn: 1 }),
    end: endOfWeek(now, { weekStartsOn: 1 }),
  };
}

export function getMtdRange(): { start: Date; end: Date } {
  const now = new Date();
  return {
    start: startOfMonth(now),
    end: endOfDay(now),
  };
}

export function getQtdRange(): { start: Date; end: Date } {
  const now = new Date();
  return {
    start: startOfQuarter(now),
    end: endOfDay(now),
  };
}

export function getYtdRange(): { start: Date; end: Date } {
  const now = new Date();
  return {
    start: startOfYear(now),
    end: endOfDay(now),
  };
}

export function getPriorPeriod(
  start: Date,
  end: Date
): { start: Date; end: Date } {
  const durationMs = end.getTime() - start.getTime();
  return {
    start: new Date(start.getTime() - durationMs - 1),
    end: new Date(start.getTime() - 1),
  };
}

export function getSamePeriodLastYear(
  start: Date,
  end: Date
): { start: Date; end: Date } {
  return {
    start: subYears(start, 1),
    end: subYears(end, 1),
  };
}

export function formatCurrency(n: number): string {
  return (
    "$" +
    Math.round(n).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
  );
}

export function formatPercent(n: number): string {
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function businessDaysInMonth(year: number, month: number): number {
  const daysInMonth = getDaysInMonth(new Date(year, month - 1, 1));
  let count = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dow = getDay(new Date(year, month - 1, day));
    if (dow !== 0 && dow !== 6) {
      count++;
    }
  }
  return count;
}
