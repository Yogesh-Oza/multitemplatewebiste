'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type ChartSlice = {
  key: string;
  label: string;
  value: number;
  color: string;
  href?: string;
  /** Optional secondary amount (e.g. revenue) shown next to count/% */
  amount?: number;
};

function formatInr(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0);
}

/** Compact INR: ₹14.00L / ₹2.81 Cr / ₹1.2k */
export function formatInrCompact(n: number) {
  const v = Math.abs(n || 0);
  if (v >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(2)} Cr`;
  if (v >= 1_00_000) return `₹${(n / 1_00_000).toFixed(2)}L`;
  if (v >= 1_000) return `₹${(n / 1_000).toFixed(1)}k`;
  return formatInr(n);
}

function monthLabel(ym: string) {
  // W2026-03-03 (week) | 2026-03-08 (day) | 2026-01 (month)
  if (ym.startsWith('W')) {
    const raw = ym.slice(1);
    const [y, m, d] = raw.split('-').map(Number);
    if (!y || !m || !d) return ym;
    const date = new Date(y, m - 1, d);
    return `W ${date.toLocaleString('en-IN', { day: 'numeric', month: 'short' })}`;
  }
  const parts = ym.split('-').map(Number);
  if (parts.length >= 3 && parts[0] && parts[1] && parts[2]) {
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleString('en-IN', { day: 'numeric', month: 'short' });
  }
  const [y, m] = parts;
  if (!y || !m) return ym;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
}

function formatCount(n: number) {
  const v = Math.abs(n || 0);
  if (v >= 1_00_000) return `${(n / 1_00_000).toFixed(1)}L`;
  if (v >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n || 0));
}

export function VerticalBarChart({
  title,
  description,
  bars,
  onBarClick,
}: {
  title: string;
  description?: string;
  bars: ChartSlice[];
  onBarClick?: (bar: ChartSlice) => void;
}) {
  const [hover, setHover] = useState<{
    key: string;
    x: number;
    y: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartW, setChartW] = useState(800);
  const max = Math.max(...bars.map((b) => b.value), 1);
  const chartH = 420;
  const padL = 56;
  const padR = 16;
  const padT = 28;
  const padB = 44;
  const innerW = Math.max(chartW - padL - padR, 120);
  const innerH = chartH - padT - padB;
  const gap = Math.max(8, Math.min(16, innerW / (bars.length * 8 || 1)));
  const barW = Math.max(
    12,
    (innerW - gap * (bars.length + 1)) / Math.max(bars.length, 1)
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const width = Math.floor(el.getBoundingClientRect().width);
      if (width > 0) setChartW(width);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ticks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => (max * i) / steps);
  }, [max]);

  const hovered = bars.find((b) => b.key === hover?.key) || null;
  const scaleX = chartW > 0 ? 100 / chartW : 0;
  const scaleY = chartH > 0 ? 100 / chartH : 0;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        ) : null}
      </div>

      <div ref={containerRef} className="relative w-full">
        <svg
          width={chartW}
          height={chartH}
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="block h-auto w-full max-w-full"
          style={{ width: '100%', height: 'auto' }}
        >
          {/* grid */}
          {ticks.map((t) => {
            const y = padT + innerH - (t / max) * innerH;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={chartW - padR}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400"
                  fontSize="10"
                >
                  {formatInrCompact(t).replace('₹', '')}
                </text>
              </g>
            );
          })}

          {bars.map((bar, i) => {
            const h = (bar.value / max) * innerH;
            const x = padL + gap + i * (barW + gap);
            const y = padT + innerH - h;
            const active = hover?.key === bar.key;
            const tipX = x + barW / 2;
            const tipY = Math.max(padT + 8, y - 8);
            return (
              <g
                key={bar.key}
                className={onBarClick ? 'cursor-pointer' : undefined}
                onMouseEnter={() => setHover({ key: bar.key, x: tipX, y: tipY })}
                onMouseLeave={() => setHover(null)}
                onClick={() => onBarClick?.(bar)}
              >
                {/* Wider hit area so hover is easy */}
                <rect
                  x={x - 2}
                  y={padT}
                  width={barW + 4}
                  height={innerH}
                  fill="transparent"
                />
                {active ? (
                  <rect
                    x={x - 4}
                    y={padT}
                    width={barW + 8}
                    height={innerH}
                    fill="#f1f5f9"
                    rx={4}
                  />
                ) : null}
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(h, 2)}
                  fill={active ? '#0f172a' : bar.color || '#111827'}
                  rx={3}
                />
                <text
                  x={x + barW / 2}
                  y={chartH - 12}
                  textAnchor="middle"
                  className="fill-slate-500"
                  fontSize="10"
                >
                  {monthLabel(bar.label)}
                </text>
              </g>
            );
          })}
        </svg>

        {hovered && hover ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-md"
            style={{
              left: `${hover.x * scaleX}%`,
              top: `${hover.y * scaleY}%`,
            }}
          >
            <div className="whitespace-nowrap">
              <span className="font-medium text-slate-800">
                {monthLabel(hovered.label)}
              </span>
              <span className="ml-2 text-slate-600">
                {formatInrCompact(hovered.value)}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const SERIES_COLORS = ['#0f766e', '#0284c7', '#ea580c', '#7c3aed', '#111827', '#65a30d'];

export function GroupedVerticalBarChart({
  title,
  description,
  months,
  seriesKeys,
  onClick,
  valueFormat = 'inr',
  variant = 'grouped',
}: {
  title: string;
  description?: string;
  months: Array<{
    month: string;
    series: Array<{ key: string; label: string; amount: number }>;
  }>;
  seriesKeys: Array<{ key: string; label: string; color?: string }>;
  onClick?: () => void;
  valueFormat?: 'inr' | 'count';
  /** grouped = side-by-side bars; stacked = subdivided single bar per period */
  variant?: 'grouped' | 'stacked';
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartW, setChartW] = useState(800);
  const [hover, setHover] = useState<{
    month: string;
    key: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const width = Math.floor(el.getBoundingClientRect().width);
      if (width > 0) setChartW(width);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chartH = 420;
  const padL = 56;
  const padR = 16;
  const padT = 28;
  const padB = 44;
  const innerW = Math.max(chartW - padL - padR, 120);
  const innerH = chartH - padT - padB;
  const stacked = variant === 'stacked';

  const monthTotals = months.map((m) =>
    seriesKeys.reduce(
      (sum, sk) => sum + (m.series.find((s) => s.key === sk.key)?.amount || 0),
      0
    )
  );

  const max = Math.max(
    1,
    ...(stacked
      ? monthTotals
      : months.flatMap((m) => m.series.map((s) => s.amount || 0)))
  );

  const groupGap = stacked ? 16 : 10;
  const groupW =
    (innerW - groupGap * (months.length + 1)) / Math.max(months.length, 1);
  const barGap = 2;
  const barCount = Math.max(seriesKeys.length, 1);
  const barW = stacked
    ? Math.max(18, Math.min(64, groupW * 0.55))
    : Math.max(4, (groupW - barGap * (barCount + 1)) / barCount);

  const ticks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => (max * i) / steps);
  }, [max]);

  const colorFor = (key: string, idx: number) =>
    seriesKeys.find((s) => s.key === key)?.color || SERIES_COLORS[idx % SERIES_COLORS.length];

  const formatValue = (n: number) =>
    valueFormat === 'count' ? formatCount(n) : formatInrCompact(n);

  const hoveredAmount = (() => {
    if (!hover) return null;
    const month = months.find((m) => m.month === hover.month);
    const series = month?.series.find((s) => s.key === hover.key);
    if (!series) return null;
    const total = seriesKeys.reduce(
      (sum, sk) => sum + (month?.series.find((s) => s.key === sk.key)?.amount || 0),
      0
    );
    return {
      label: series.label,
      amount: series.amount,
      total,
      month: hover.month,
      x: hover.x,
      y: hover.y,
    };
  })();
  const scaleX = chartW > 0 ? 100 / chartW : 0;
  const scaleY = chartH > 0 ? 100 / chartH : 0;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        ) : null}
      </div>

      {seriesKeys.length > 1 ? (
        <div className="flex flex-wrap gap-3 text-xs text-slate-600">
          {seriesKeys.map((s, i) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: colorFor(s.key, i) }}
              />
              <span className="max-w-[180px] truncate" title={s.label}>
                {s.label}
              </span>
            </span>
          ))}
        </div>
      ) : null}

      <div
        ref={containerRef}
        className={`relative w-full ${onClick ? 'cursor-pointer' : ''}`}
        onClick={onClick}
      >
        <svg
          width={chartW}
          height={chartH}
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="block h-auto w-full max-w-full"
          style={{ width: '100%', height: 'auto' }}
        >
          {ticks.map((t) => {
            const y = padT + innerH - (t / max) * innerH;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={chartW - padR}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400"
                  fontSize="10"
                >
                  {valueFormat === 'count'
                    ? formatCount(t)
                    : formatInrCompact(t).replace('₹', '')}
                </text>
              </g>
            );
          })}

          {months.map((month, mi) => {
            const groupX = padL + groupGap + mi * (groupW + groupGap);
            if (stacked) {
              const x = groupX + (groupW - barW) / 2;
              let stackedFromBottom = 0;
              return (
                <g key={month.month}>
                  {seriesKeys.map((sk, si) => {
                    const amount =
                      month.series.find((s) => s.key === sk.key)?.amount || 0;
                    const h = (amount / max) * innerH;
                    const y = padT + innerH - stackedFromBottom - h;
                    const tipX = x + barW / 2;
                    const tipY = Math.max(padT + 8, y + Math.max(h, 0) / 2);
                    const isHover =
                      hover?.month === month.month && hover?.key === sk.key;
                    stackedFromBottom += h;
                    return (
                      <rect
                        key={sk.key}
                        x={x}
                        y={y}
                        width={barW}
                        height={Math.max(h, amount > 0 ? 1 : 0)}
                        fill={colorFor(sk.key, si)}
                        opacity={isHover ? 1 : 0.92}
                        onMouseEnter={() =>
                          setHover({
                            month: month.month,
                            key: sk.key,
                            x: tipX,
                            y: tipY,
                          })
                        }
                        onMouseLeave={() => setHover(null)}
                      />
                    );
                  })}
                  <text
                    x={groupX + groupW / 2}
                    y={chartH - 14}
                    textAnchor="middle"
                    className="fill-slate-500"
                    fontSize="10"
                  >
                    {monthLabel(month.month)}
                  </text>
                </g>
              );
            }

            return (
              <g key={month.month}>
                {seriesKeys.map((sk, si) => {
                  const amount =
                    month.series.find((s) => s.key === sk.key)?.amount || 0;
                  const h = (amount / max) * innerH;
                  const x = groupX + barGap + si * (barW + barGap);
                  const y = padT + innerH - h;
                  const isHover =
                    hover?.month === month.month && hover?.key === sk.key;
                  const tipX = x + barW / 2;
                  const tipY = Math.max(padT + 8, y - 6);
                  return (
                    <rect
                      key={sk.key}
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(h, amount > 0 ? 2 : 0)}
                      fill={colorFor(sk.key, si)}
                      opacity={isHover ? 1 : 0.9}
                      rx={2}
                      onMouseEnter={() =>
                        setHover({
                          month: month.month,
                          key: sk.key,
                          x: tipX,
                          y: tipY,
                        })
                      }
                      onMouseLeave={() => setHover(null)}
                    />
                  );
                })}
                <text
                  x={groupX + groupW / 2}
                  y={chartH - 14}
                  textAnchor="middle"
                  className="fill-slate-500"
                  fontSize="10"
                >
                  {monthLabel(month.month)}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredAmount ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-md"
            style={{
              left: `${hoveredAmount.x * scaleX}%`,
              top: `${hoveredAmount.y * scaleY}%`,
            }}
          >
            <div className="max-w-[240px] whitespace-nowrap">
              <span className="font-medium text-slate-800">
                {monthLabel(hoveredAmount.month)}
              </span>
              <span className="ml-2 text-slate-600">
                {hoveredAmount.label}: {formatValue(hoveredAmount.amount)}
              </span>
              {stacked ? (
                <span className="ml-2 text-slate-400">
                  · total {formatValue(hoveredAmount.total)}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function DonutChart({
  title,
  description,
  slices,
  onSliceClick,
  valueMode = 'count',
}: {
  title: string;
  description?: string;
  slices: ChartSlice[];
  onSliceClick?: (slice: ChartSlice) => void;
  /** What the ring proportions use */
  valueMode?: 'count' | 'amount';
}) {
  const total = slices.reduce((s, x) => {
    const raw = valueMode === 'amount' ? x.amount ?? x.value : x.value;
    return s + (Number(raw) || 0);
  }, 0);
  const size = 168;
  const stroke = 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const safeTotal = total || 1;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={stroke}
          />
          {slices.map((slice) => {
            const raw =
              valueMode === 'amount' ? slice.amount ?? slice.value : slice.value;
            const len = (raw / safeTotal) * c;
            const el = (
              <circle
                key={slice.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={slice.color}
                strokeWidth={stroke}
                strokeDasharray={`${Math.max(len, 0)} ${Math.max(c - len, 0)}`}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                className={onSliceClick ? 'cursor-pointer hover:opacity-85' : undefined}
                onClick={() => onSliceClick?.(slice)}
              >
                <title>
                  {slice.label}:{' '}
                  {valueMode === 'amount'
                    ? formatInrCompact(raw)
                    : raw}
                </title>
              </circle>
            );
            offset += len;
            return el;
          })}
        </svg>

        <ul className="w-full space-y-2 text-sm">
          {slices.map((slice) => {
            const raw =
              valueMode === 'amount' ? slice.amount ?? slice.value : slice.value;
            const pct = ((raw / safeTotal) * 100).toFixed(1);
            return (
              <li key={slice.key}>
                <button
                  type="button"
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-1.5 py-1 text-left ${
                    onSliceClick ? 'hover:bg-slate-50' : ''
                  }`}
                  onClick={() => onSliceClick?.(slice)}
                  disabled={!onSliceClick}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: slice.color }}
                    />
                    <span className="truncate text-slate-700">{slice.label}</span>
                  </span>
                  <span className="shrink-0 text-right text-slate-900">
                    {valueMode === 'amount' ? (
                      <>
                        <span className="font-medium">{pct}%</span>
                        <span className="ml-2 text-slate-500">
                          {formatInrCompact(raw)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium">{slice.value}</span>
                        {typeof slice.amount === 'number' ? (
                          <span className="ml-2 text-slate-500">
                            {formatInrCompact(slice.amount)}
                          </span>
                        ) : null}
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Keep horizontal bars for dense lists if needed */
export function BarChart({
  title,
  description,
  bars,
  onBarClick,
  valueIsMoney,
}: {
  title: string;
  description?: string;
  bars: ChartSlice[];
  onBarClick?: (bar: ChartSlice) => void;
  valueIsMoney?: boolean;
}) {
  const max = Math.max(...bars.map((b) => b.value), 1);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        ) : null}
      </div>
      <div className="space-y-2">
        {bars.length === 0 ? (
          <p className="text-sm text-slate-500">No data yet</p>
        ) : (
          bars.map((bar) => (
            <button
              key={bar.key}
              type="button"
              className={`w-full text-left ${onBarClick ? 'cursor-pointer' : 'cursor-default'}`}
              onClick={() => onBarClick?.(bar)}
              disabled={!onBarClick}
            >
              <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                <span>{bar.label}</span>
                <span className="font-medium text-slate-800">
                  {valueIsMoney ? formatInrCompact(bar.value) : bar.value}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(4, (bar.value / max) * 100)}%`,
                    background: bar.color,
                  }}
                />
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export { formatInr };
