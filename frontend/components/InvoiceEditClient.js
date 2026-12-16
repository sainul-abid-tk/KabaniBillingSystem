"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import InvoiceForm from "@/components/InvoiceForm";
import { PageLoading } from "@/components/ui/Loading";

export default function InvoiceEditClient() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const invoiceQuery = useQuery({ queryKey: queryKeys.invoice(id), queryFn: () => api.get(`/invoices/${id}`), enabled: Boolean(id) });
  const customersQuery = useQuery({ queryKey: queryKeys.customers(""), queryFn: () => api.get("/customers") });
  const updateInvoice = useMutation({
    mutationFn: (values) => api.put(`/invoices/${id}`, values),
    onSuccess: (invoice) => { queryClient.setQueryData(queryKeys.invoice(id), invoice); queryClient.invalidateQueries({ queryKey: ["invoices"] }); queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }); router.push(`/invoices/${id}`); },
  });
  if (invoiceQuery.isPending || customersQuery.isPending) return <PageLoading/>;
  if (invoiceQuery.isError) return <div className="rounded-xl bg-rose-50 p-5 text-sm text-rose-700">{getErrorMessage(invoiceQuery.error, "Unable to load invoice")}</div>;
  if (invoiceQuery.data.status !== "Unpaid") return <div className="space-y-4"><p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Paid invoices cannot be edited.</p><Link href={`/invoices/${id}`} className="btn-secondary">Back to invoice</Link></div>;
  return <div className="space-y-6"><Link href={`/invoices/${id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16}/>Back to invoice</Link><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Update billing record</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Edit invoice</h1><p className="mt-1 text-sm text-slate-500">{invoiceQuery.data.invoiceNumber}</p></div>{updateInvoice.isError && <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{getErrorMessage(updateInvoice.error)}</div>}<InvoiceForm customers={customersQuery.data || []} initialInvoice={invoiceQuery.data} onSubmit={(values) => updateInvoice.mutate(values)} onCancel={() => router.push(`/invoices/${id}`)} isSaving={updateInvoice.isPending}/></div>;
}
