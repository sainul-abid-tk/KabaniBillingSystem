"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Pencil, ReceiptText } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { formatDate, formatMoney } from "@/lib/format";
import StatusBadge from "@/components/ui/StatusBadge";
import { PageLoading } from "@/components/ui/Loading";

export default function InvoiceDetailClient() {
  const params = useParams();
  const queryClient = useQueryClient();
  const id = params.id;
  const { data: invoice, isPending, isError, error } = useQuery({ queryKey: queryKeys.invoice(id), queryFn: () => api.get(`/invoices/${id}`), enabled: Boolean(id) });
  const updateStatus = useMutation({
    mutationFn: (status) => api.patch(`/invoices/${id}/status`, { status }),
    onSuccess: (updated) => { queryClient.setQueryData(queryKeys.invoice(id), updated); queryClient.invalidateQueries({ queryKey: ["invoices"] }); queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }); },
  });

  if (isPending) return <PageLoading/>;
  if (isError) return <div className="rounded-xl bg-rose-50 p-5 text-sm text-rose-700">{getErrorMessage(error, "Invoice not found")}</div>;
  const items = invoice.items || [];

  return <div className="space-y-6"><Link href="/invoices" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft size={16}/>Back to invoices</Link><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Invoice details</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{invoice.invoiceNumber}</h1><p className="mt-1 text-sm text-slate-500">Created {formatDate(invoice.createdAt)}</p></div><div className="flex flex-wrap gap-2">{invoice.status === "Unpaid" && <Link href={`/invoices/${id}/edit`} className="btn-secondary"><Pencil size={16}/>Edit invoice</Link>}{invoice.status === "Unpaid" && <button className="btn-primary" disabled={updateStatus.isPending} onClick={() => { if (window.confirm("Confirm that this invoice has been paid?")) updateStatus.mutate("Paid"); }}><CheckCircle2 size={16}/>Mark as paid</button>}</div></div>{updateStatus.isError && <div role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{getErrorMessage(updateStatus.error)}</div>}
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]"><section className="card overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><ReceiptText size={20}/></span><div><h2 className="font-semibold text-slate-900">Invoice items</h2><p className="text-xs text-slate-500">{items.length} line item{items.length === 1 ? "" : "s"}</p></div></div><StatusBadge status={invoice.status}/></div><div className="overflow-x-auto"><table className="w-full min-w-[520px]"><thead className="bg-slate-50"><tr><th className="table-head">Description</th><th className="table-head text-right">Qty</th><th className="table-head text-right">Unit price</th><th className="table-head text-right">Total</th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((item, index) => <tr key={`${item.description}-${index}`}><td className="table-cell font-medium text-slate-900">{item.description}</td><td className="table-cell text-right">{item.quantity}</td><td className="table-cell text-right">{formatMoney(item.unitPricePaise)}</td><td className="table-cell text-right font-semibold">{formatMoney(item.lineTotalPaise)}</td></tr>)}</tbody></table></div><div className="flex justify-end border-t border-slate-100 bg-slate-50/70 p-5"><div className="w-full max-w-xs"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">Total amount</span><span className="text-2xl font-bold text-slate-900">{formatMoney(invoice.totalAmountPaise)}</span></div></div></div></section>
      <aside className="space-y-4"><section className="card p-5"><h2 className="font-semibold text-slate-900">Billed to</h2><p className="mt-4 font-semibold text-slate-900">{invoice.customerId?.name || "—"}</p><p className="mt-1 break-all text-sm text-slate-500">{invoice.customerId?.email || ""}</p></section><section className="card p-5"><h2 className="font-semibold text-slate-900">Dates</h2><div className="mt-4 space-y-3"><div className="flex justify-between gap-3 text-sm"><span className="text-slate-500">Invoice date</span><span className="font-medium">{formatDate(invoice.invoiceDate || invoice.createdAt)}</span></div><div className="flex justify-between gap-3 text-sm"><span className="text-slate-500">Due date</span><span className="font-medium">{formatDate(invoice.dueDate)}</span></div></div></section><section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5"><p className="text-sm font-semibold text-blue-900">Payment status</p><p className="mt-1 text-xs leading-5 text-blue-700">{invoice.status === "Paid" ? "This invoice is marked as paid. Editing is disabled." : "This invoice is awaiting payment. You can edit it or mark it paid once confirmed."}</p></section></aside></div>
  </div>;
}
