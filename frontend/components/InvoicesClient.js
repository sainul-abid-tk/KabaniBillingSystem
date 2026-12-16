"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Eye } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { formatDate, formatMoney } from "@/lib/format";
import StatusBadge from "@/components/ui/StatusBadge";
import { EmptyState, TableSkeleton } from "@/components/ui/Loading";

export default function InvoicesClient() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { data = [], isPending, isError, error } = useQuery({
    queryKey: queryKeys.invoices(status),
    queryFn: () => api.get("/invoices", { params: status === "all" ? {} : { status } }),
  });
  const visible = data.filter((invoice) => `${invoice.invoiceNumber} ${invoice.customerId?.name || ""}`.toLowerCase().includes(search.toLowerCase()));
  const markPaid = useMutation({
    mutationFn: ({ id, nextStatus }) => api.patch(`/invoices/${id}/status`, { status: nextStatus }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["invoices"] }); queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }); },
  });

  return <div className="space-y-7">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Billing</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Invoices</h1><p className="mt-1 text-sm text-slate-500">Create, track and manage customer invoices.</p></div><Link href="/invoices/new" className="btn-primary"><Plus size={17}/>Create invoice</Link></div>
    <section className="card overflow-hidden"><div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2">{["all", "Unpaid", "Paid"].map((item) => <button key={item} onClick={() => setStatus(item)} className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${status === item ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{item === "all" ? "All invoices" : item}</button>)}</div><div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-3 text-slate-400" size={16}/><input className="field pl-9" placeholder="Search invoice or customer" value={search} onChange={(e) => setSearch(e.target.value)}/></div></div>
      {isPending ? <TableSkeleton/> : isError ? <p className="p-6 text-sm text-rose-600">{getErrorMessage(error, "Unable to load invoices")}</p> : visible.length === 0 ? <EmptyState title="No invoices found" description="Create an invoice or change your filters." action={<Link href="/invoices/new" className="btn-primary"><Plus size={16}/>Create invoice</Link>}/> : <div className="overflow-x-auto"><table className="w-full min-w-[760px]"><thead className="bg-slate-50/80"><tr><th className="table-head">Invoice</th><th className="table-head">Customer</th><th className="table-head">Invoice date</th><th className="table-head">Due date</th><th className="table-head">Amount</th><th className="table-head">Status</th><th className="table-head text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map((invoice) => <tr key={invoice._id} className="hover:bg-slate-50/70"><td className="table-cell font-semibold text-slate-900">{invoice.invoiceNumber}</td><td className="table-cell">{invoice.customerId?.name || "—"}</td><td className="table-cell">{formatDate(invoice.invoiceDate || invoice.createdAt)}</td><td className="table-cell">{formatDate(invoice.dueDate)}</td><td className="table-cell font-semibold">{formatMoney(invoice.totalAmountPaise)}</td><td className="table-cell"><StatusBadge status={invoice.status}/></td><td className="table-cell text-right"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600" href={`/invoices/${invoice._id}`}><Eye size={15}/>View</Link></td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
