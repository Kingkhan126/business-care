import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { DashboardService } from "@/server/services/DashboardService";
import { OverviewMetrics } from "@/components/dashboard/OverviewMetrics";
import { FinancialOverviewChart } from "@/components/dashboard/FinancialOverviewChart";
import { BankingLiquidityPanel } from "@/components/dashboard/BankingLiquidityPanel";
import { RecentActivityList, type ActivityItem } from "@/components/dashboard/RecentActivityList";
import { HeroBanner } from "@/components/dashboard/HeroBanner";

export default async function DashboardPage() {
  const user = await getCurrentSessionUser();
  if (!user || !user.activeOrganizationId) redirect("/login");
  const data = await DashboardService.getSummary(user);
  const { organization, access } = data;
  const activities: ActivityItem[] = [
    ...data.invoices.map(inv => ({ id: `inv-${inv.id}`, type: "INVOICE" as const, title: inv.invoiceNumber, party: inv.customer.displayName, date: inv.createdAt.toISOString(), amount: Number(inv.total), currency: inv.currency, status: inv.status, href: "/invoices" })),
    ...data.expenses.map(exp => ({ id: `exp-${exp.id}`, type: "EXPENSE" as const, title: exp.expenseNumber, party: exp.category?.name || "Expense", date: exp.createdAt.toISOString(), amount: Number(exp.total), currency: exp.currency, status: exp.status, href: `/expenses/${exp.id}` })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 8);
  return (
    <div className="space-y-6">
      <HeroBanner organizationName={organization.name} logoUrl={organization.logoUrl} roleName={user.roleName || "Member"} permissions={user.permissions} />
      <OverviewMetrics data={{totalRevenue:data.totalRevenue,totalExpenses:data.totalExpenses,netProfit:data.netProfit,receivables:data.receivables,unpaidExpenses:data.unpaidExpenses,monthlyData:data.monthlyData}} access={access} currency={organization.currency}/>
      <div className="analytics">
        {access.reports && <FinancialOverviewChart data={data.monthlyData} currency={organization.currency} />}
        {access.banking && <BankingLiquidityPanel accounts={data.accounts.map(a => ({ ...a, institutionName: a.institutionName || "Bank", accountNumberMasked: a.accountNumberMasked || "" }))} currency={organization.currency} totalBalance={data.cash} canTransfer={user.permissions.includes("banking.transfer")} canReconcile={user.permissions.includes("banking.reconcile")} />}
      </div>
      {(access.invoices || access.expenses) && <RecentActivityList activities={activities} currency={organization.currency} />}
      {!Object.values(access).some(Boolean) && <p className="rounded-xl border border-white/10 p-6 text-slate-300">Your workspace is ready. Ask your organization administrator for access to the modules you need.</p>}
    </div>
  );
}
