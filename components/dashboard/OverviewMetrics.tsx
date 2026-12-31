"use client";
import React from "react";
import { TrendingUp, PieChart, FileText, Receipt, Wallet } from "lucide-react";
import { MetricCard } from "./MetricCard";
import { CalculationEngine } from "@/server/services/CalculationEngine";
import type { MonthlyDataPoint } from "./FinancialOverviewChart";

interface Props {
  data: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    receivables: number;
    unpaidExpenses: number;
    monthlyData: MonthlyDataPoint[];
  };
  access: { reports: boolean; invoices: boolean; expenses: boolean };
  currency: string;
}
export function OverviewMetrics({ data: all, access, currency }: Props) {
  const [months, setMonths] = React.useState(0);
  const format = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
      value,
    );
  const sum = (points: MonthlyDataPoint[], key: "revenue" | "expenses") =>
    CalculationEngine.roundMoney(points.reduce((sum, p) => sum + p[key], 0));
  const period = all.monthlyData.slice(-months);
  const before = all.monthlyData.slice(-2 * months, -months);
  const revenue = sum(period, "revenue"),
    expenses = sum(period, "expenses");
  const data = months
    ? {
        ...all,
        totalRevenue: revenue,
        totalExpenses: expenses,
        netProfit: CalculationEngine.roundMoney(revenue - expenses),
      }
    : all;
  function comparison(value: number, prior: number, base: string) {
    if (!months) return base;
    if (!prior || before.length !== months)
      return months === 1 ? "This month · UTC" : "Last 3 months · UTC";
    const pct = ((value - prior) / Math.abs(prior)) * 100;
    return (
      (pct > 0 ? "+" : "") +
      pct.toFixed(1) +
      "% vs prior " +
      (months === 1 ? "month" : "3 months")
    );
  }
  const priorRevenue = sum(before, "revenue"),
    priorExpenses = sum(before, "expenses");
  return (
    <div className="space-y-3">
      {access.reports && (
        <div className="flex items-center justify-between">
          <h2 className="text-lg">Financial overview</h2>
          <select
            aria-label="Revenue, expenses and profit period"
            className="px-3"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={0}>All time</option>
            <option value={1}>This month</option>
            <option value={3}>Last 3 months</option>
          </select>
        </div>
      )}
      <div className="stats dashboard-stats">
        {access.reports && (
          <>
            <MetricCard
              title="Revenue"
              value={format(data.totalRevenue)}
              subtitle={comparison(
                data.totalRevenue,
                priorRevenue,
                "All-time ledger revenue",
              )}
              icon={TrendingUp}
              accent="emerald"
              href="/accounting/profit-loss"
            />
            <MetricCard
              title="Expenses"
              value={format(data.totalExpenses)}
              subtitle={comparison(
                data.totalExpenses,
                priorExpenses,
                "All-time ledger costs",
              )}
              icon={PieChart}
              accent="rose"
              href="/accounting/profit-loss"
            />
            <MetricCard
              title="Net Profit"
              value={format(data.netProfit)}
              subtitle={comparison(
                data.netProfit,
                priorRevenue - priorExpenses,
                "All-time revenue less costs",
              )}
              icon={Wallet}
              accent="indigo"
              href="/accounting/profit-loss"
            />
          </>
        )}
        {access.invoices && (
          <MetricCard
            title="Receivables"
            value={format(data.receivables)}
            subtitle={`Current balance in ${currency}`}
            icon={FileText}
            accent="amber"
            href="/invoices"
          />
        )}
        {access.expenses && (
          <MetricCard
            title="Unpaid Expenses"
            value={format(data.unpaidExpenses)}
            subtitle={`Current balance in ${currency}`}
            icon={Receipt}
            accent="rose"
            href="/expenses"
          />
        )}
      </div>
    </div>
  );
}
