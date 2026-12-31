"use client";

import * as React from "react";
import { useState } from "react";
import {
  TrendingUp,
  ArrowUpRight,
  DollarSign,
  Calendar,
  Layers,
} from "lucide-react";

export interface MonthlyDataPoint {
  label: string;
  fullLabel: string;
  revenue: number;
  expenses: number;
}

export interface FinancialOverviewChartProps {
  data: MonthlyDataPoint[];
  currency?: string;
}

export function FinancialOverviewChart({
  data: history,
  currency = "USD",
}: FinancialOverviewChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const [months, setMonths] = useState(6);
  const data = history.slice(-months);

  // Compute scale boundaries
  const minValue =
    Math.floor(
      (Math.min(...data.flatMap((d) => [d.revenue, d.expenses]), 0) * 1.2) /
        500,
    ) * 500;
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 0);
  const maxExpenses = Math.max(...data.map((d) => d.expenses), 0);
  const rawMax = Math.max(maxRevenue, maxExpenses);
  const maxValue = rawMax === 0 ? 1000 : Math.ceil((rawMax * 1.2) / 500) * 500;

  // Chart coordinates
  const width = 640;
  const height = 240;
  const paddingX = 52;
  const paddingY = 30;
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;

  // Helper to map index to X coord
  const getX = (index: number) => {
    if (data.length <= 1) return paddingX + usableWidth / 2;
    return paddingX + (index / (data.length - 1)) * usableWidth;
  };

  // Helper to map value to Y coord
  const getY = (value: number) => {
    return (
      height -
      paddingY -
      ((value - minValue) / (maxValue - minValue)) * usableHeight
    );
  };

  // Build SVG path strings with smooth curves
  const buildSmoothPath = (values: number[]) => {
    if (values.length === 0) return "";
    const points = values.map((v, i) => ({ x: getX(i), y: getY(v) }));
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX = (p0.x + p1.x) / 2;
      path += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return path;
  };

  // Area fill paths
  const revenueLine = buildSmoothPath(data.map((d) => d.revenue));
  const expensesLine = buildSmoothPath(data.map((d) => d.expenses));

  const revenueArea = revenueLine
    ? `${revenueLine} L ${getX(data.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`
    : "";
  const expensesArea = expensesLine
    ? `${expensesLine} L ${getX(data.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`
    : "";

  const totalRevenue = data.reduce((s, d) => s + d.revenue, 0);
  const totalExpenses = data.reduce((s, d) => s + d.expenses, 0);
  const netProfit = totalRevenue - totalExpenses;

  // Grid lines
  const gridSteps = 4;
  const gridLines = Array.from({ length: gridSteps + 1 }, (_, i) => {
    const val = maxValue - ((maxValue - minValue) / gridSteps) * i;
    const y = getY(val);
    return { val, y };
  });

  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="relative overflow-hidden rounded-2xl glass-card-3d p-6">
      {/* Top ambient highlight */}
      <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-b from-indigo-500/10 via-transparent to-transparent opacity-60" />

      {/* Header bar */}
      <div className="flex flex-col gap-4 flex-wrap xl:flex-row xl:items-center xl:justify-between border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white text-depth">
              Revenue vs. expenses
            </h3>
            <select
              aria-label="Chart period"
              className="px-2"
              value={months}
              onChange={(e) => {
                setMonths(Number(e.target.value));
                setHoveredIndex(null);
              }}
            >
              <option value={6}>6 months</option>
              <option value={3}>3 months</option>
            </select>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Monthly revenue and expenses from posted ledger entries (UTC).
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="text-slate-300 font-medium">Revenue</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="text-slate-300 font-medium">Expenses</span>
          </div>
        </div>
      </div>

      {/* Financial KPIs Banner inside chart */}
      <div className="grid sm:grid-cols-3 gap-3 my-4 rounded-xl glass-surface p-3 border border-white/5 text-center">
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-400">
            Revenue
          </span>
          <p className="text-sm sm:text-base font-bold text-emerald-400 font-mono mt-0.5">
            {currency}{" "}
            {totalRevenue.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
        <div className="border-x border-white/5">
          <span className="text-[10px] uppercase font-semibold text-slate-400">
            Expenses
          </span>
          <p className="text-sm sm:text-base font-bold text-rose-400 font-mono mt-0.5">
            {currency}{" "}
            {totalExpenses.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-400">
            Net Profit
          </span>
          <p className="text-sm sm:text-base font-bold text-indigo-300 font-mono mt-0.5">
            {currency}{" "}
            {netProfit.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
      </div>

      <table className="sr-only">
        <caption>Posted ledger entries in {currency}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.fullLabel}>
              <th>{d.fullLabel}</th>
              <td>Revenue {d.revenue}</td>
              <td>Expenses {d.expenses}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!data.some((d) => d.revenue || d.expenses) && (
        <p className="text-center text-slate-400 text-sm">
          No revenue or expenses in this period.
        </p>
      )}
      <div
        className="relative mt-2 w-full select-none"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <svg
          role="img"
          aria-label={`Monthly revenue and expenses in ${currency}`}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
        >
          <defs>
            {/* Revenue Gradient */}
            <linearGradient id="revenue-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
            </linearGradient>

            {/* Expenses Gradient */}
            <linearGradient id="expenses-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines & Y-axis labels */}
          {gridLines.map(({ val, y }, idx) => (
            <g key={idx}>
              <line
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="rgba(255, 255, 255, 0.06)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={paddingX - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[12px] font-mono"
              >
                {Math.abs(val) >= 1000
                  ? new Intl.NumberFormat("en-US", {
                      notation: "compact",
                      maximumFractionDigits: 2,
                    }).format(val)
                  : val.toFixed(0)}
              </text>
            </g>
          ))}

          {/* Area Fills */}
          {revenueArea && (
            <path d={revenueArea} fill="url(#revenue-gradient)" />
          )}
          {expensesArea && (
            <path d={expensesArea} fill="url(#expenses-gradient)" />
          )}

          {/* Stroke Lines */}
          {expensesLine && (
            <path
              d={expensesLine}
              fill="none"
              stroke="#fb7185"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
          {revenueLine && (
            <path
              d={revenueLine}
              fill="none"
              stroke="#34d399"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* X Axis month labels & interactive hitboxes */}
          {data.map((point, index) => {
            const x = getX(index);
            const isHovered = hoveredIndex === index;
            const revY = getY(point.revenue);
            const expY = getY(point.expenses);

            return (
              <g
                key={index}
                className="cursor-pointer"
                tabIndex={0}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                onMouseEnter={() => setHoveredIndex(index)}
              >
                {/* Vertical hover indicator line */}
                {isHovered && (
                  <line
                    x1={x}
                    y1={paddingY}
                    x2={x}
                    y2={height - paddingY}
                    stroke="rgba(99, 102, 241, 0.5)"
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                  />
                )}

                {/* Invisible wide hover column */}
                <rect
                  x={x - usableWidth / (data.length * 2)}
                  y={paddingY}
                  width={usableWidth / data.length}
                  height={usableHeight}
                  fill="transparent"
                />

                {/* Data point circles */}
                <circle
                  cx={x}
                  cy={revY}
                  r={isHovered ? 5 : 3.5}
                  fill="#34d399"
                  stroke="#020617"
                  strokeWidth="2"
                  className="transition-all duration-150"
                />
                <circle
                  cx={x}
                  cy={expY}
                  r={isHovered ? 5 : 3.5}
                  fill="#fb7185"
                  stroke="#020617"
                  strokeWidth="2"
                  className="transition-all duration-150"
                />

                {/* X label */}
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-mono transition-colors ${
                    isHovered ? "fill-white font-bold" : "fill-slate-400"
                  }`}
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Glass Tooltip */}
        {activePoint && hoveredIndex !== null && (
          <div
            className="pointer-events-none absolute z-20 rounded-xl glass-panel p-2.5 shadow-glass-lg border border-indigo-500/20 text-xs text-white"
            style={{
              left: `clamp(112px, ${(getX(hoveredIndex) / width) * 100}%, 100% - 112px)`,
              top: "10%",
              transform: "translate(-50%, 0)",
            }}
          >
            <div className="font-semibold text-slate-300 font-mono text-[11px] border-b border-white/10 pb-1 mb-1.5">
              {activePoint.fullLabel}
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-emerald-400 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Revenue:
                </span>
                <span className="font-semibold text-white">
                  {currency} {activePoint.revenue.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-rose-400 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                  Expenses:
                </span>
                <span className="font-semibold text-white">
                  {currency} {activePoint.expenses.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/5">
                <span className="text-indigo-300">Net:</span>
                <span
                  className={`font-semibold ${
                    activePoint.revenue - activePoint.expenses >= 0
                      ? "text-emerald-300"
                      : "text-rose-300"
                  }`}
                >
                  {currency}{" "}
                  {(activePoint.revenue - activePoint.expenses).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
