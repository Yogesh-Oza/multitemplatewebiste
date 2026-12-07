export type OverviewRangeKey =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'thisMonth'
  | 'lastMonth'
  | 'last90'
  | 'lastYear'
  | 'custom'
  | 'all';

export const OVERVIEW_RANGE_OPTIONS: Array<{ key: OverviewRangeKey; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'last90', label: 'Last 90 Days' },
  { key: 'lastYear', label: 'Last Year' },
  { key: 'custom', label: 'Custom' },
  { key: 'all', label: 'All time' },
];

export function normalizeOverviewRange(r: string | null): OverviewRangeKey {
  if (!r) return 'thisMonth';
  if (OVERVIEW_RANGE_OPTIONS.some((o) => o.key === r)) return r as OverviewRangeKey;
  if (r === '1d') return 'today';
  if (r === '7d') return 'last7';
  if (r === '30d') return 'last30';
  if (r === '90d') return 'last90';
  if (r === '180d') return 'lastYear';
  if (r === '365d') return 'thisMonth';
  return 'thisMonth';
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

/** Resolve inclusive from/to for overview + subdomain date filtering. */
export function resolveOverviewDateRange(
  key: OverviewRangeKey,
  now = new Date(),
  customFrom?: string,
  customTo?: string
): { from: Date | null; to: Date } {
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (key === 'all') return { from: null, to: todayEnd };

  if (key === 'today') return { from: todayStart, to: todayEnd };

  if (key === 'yesterday') {
    const y = new Date(todayStart);
    y.setDate(y.getDate() - 1);
    return { from: y, to: endOfDay(y) };
  }

  if (key === 'last7') {
    const from = new Date(todayStart);
    from.setDate(from.getDate() - 6);
    return { from, to: todayEnd };
  }

  if (key === 'last30') {
    const from = new Date(todayStart);
    from.setDate(from.getDate() - 29);
    return { from, to: todayEnd };
  }

  if (key === 'thisMonth') {
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    const to = endOfDay(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    return { from, to };
  }

  if (key === 'lastMonth') {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = endOfDay(new Date(now.getFullYear(), now.getMonth(), 0));
    return { from, to };
  }

  if (key === 'last90') {
    const from = new Date(todayStart);
    from.setDate(from.getDate() - 89);
    return { from, to: todayEnd };
  }

  if (key === 'lastYear') {
    const from = new Date(todayStart);
    from.setFullYear(from.getFullYear() - 1);
    return { from, to: todayEnd };
  }

  const parsedFrom = customFrom ? startOfDay(new Date(customFrom)) : null;
  const parsedTo = customTo ? endOfDay(new Date(customTo)) : todayEnd;
  return {
    from:
      parsedFrom && !Number.isNaN(parsedFrom.getTime()) ? parsedFrom : todayStart,
    to: parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo : todayEnd,
  };
}

export function isDateInOverviewRange(
  date: Date | string,
  key: OverviewRangeKey,
  customFrom?: string,
  customTo?: string,
  now = new Date()
) {
  const { from, to } = resolveOverviewDateRange(key, now, customFrom, customTo);
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return false;
  if (from && d < from) return false;
  if (d > to) return false;
  return true;
}
