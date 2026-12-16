"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, CircleDollarSign, FileText, Plus, ReceiptText, TrendingUp, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { formatDate, formatMoney } from "@/lib/format";
import StatusBadge from "@/components/ui/StatusBadge";
import { TableSkeleton, EmptyState } from "@/components/ui/Loading";

function MetricCard({ title, value, subtitle, icon: Icon, tone }) {
  const tones = { blue: "bg-blue-50 text-blue-600", emerald: "bg-emerald-50 text-emerald-600", amber: "bg-amber-50 text-amber-600", violet: "bg-violet-50 text-violet-600" };
  return <div className="card p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{title}</p><p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div><span className={`grid h-11 w-11 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20}/></span></div></div>;
}

export default function DashboardClient() {
  const { data, isPending, isError, error } = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.get("/dashboard") });
  const summary = data || {};
  const recent = summary.recentInvoices || [];

  return <div className="space-y-7">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Overview</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1><p className="mt-1 text-sm text-slate-500">A quick view of your billing activity.</p></div><Link href="/invoices/new" className="btn-primary"><Plus size={17}/>Create invoice</Link></div>
    {isError && <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error.message || "Unable to load dashboard"}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard title="Total invoices" value={isPending ? "—" : summary.totalInvoices || 0} subtitle="Invoices created" icon={FileText} tone="blue"/>
      <MetricCard title="Total billed" value={isPending ? "—" : formatMoney(summary.totalBilledPaise)} subtitle="Across all invoices" icon={CircleDollarSign} tone="violet"/>
      <MetricCard title="Amount received" value={isPending ? "—" : formatMoney(summary.paidPaise)} subtitle="Marked as paid" icon={Wallet} tone="emerald"/>
      <MetricCard title="Outstanding" value={isPending ? "—" : formatMoney(summary.unpaidPaise)} subtitle="Awaiting payment" icon={TrendingUp} tone="amber"/>
    </div>
    <section className="card overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-5"><div><h2 className="font-semibold text-slate-900">Recent invoices</h2><p className="mt-1 text-xs text-slate-500">Your latest billing activity</p></div><Link href="/invoices" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700">View all <ArrowUpRight size={15}/></Link></div>
      {isPending ? <TableSkeleton rows={4}/> : recent.length === 0 ? <EmptyState title="No invoices yet" description="Create your first invoice to see billing activity here." action={<Link href="/invoices/new" className="btn-primary">Create invoice</Link>}/> : <div className="overflow-x-auto"><table className="w-full min-w-[650px]"><thead className="bg-slate-50/80"><tr><th className="table-head">Invoice</th><th className="table-head">Customer</th><th className="table-head">Date</th><th className="table-head">Amount</th><th className="table-head">Status</th><th className="table-head"></th></tr></thead><tbody className="divide-y divide-slate-100">{recent.map((invoice) => <tr key={invoice._id} className="hover:bg-slate-50/70"><td className="table-cell font-semibold text-slate-900">{invoice.invoiceNumber}</td><td className="table-cell">{invoice.customerId?.name || "Customer"}</td><td className="table-cell">{formatDate(invoice.invoiceDate || invoice.createdAt)}</td><td className="table-cell font-semibold">{formatMoney(invoice.totalAmountPaise)}</td><td className="table-cell"><StatusBadge status={invoice.status}/></td><td className="table-cell text-right"><Link href={`/invoices/${invoice._id}`} className="text-sm font-semibold text-blue-600">View</Link></td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
