"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FilePlus2 } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import InvoiceForm from "@/components/InvoiceForm";
import { PageLoading } from "@/components/ui/Loading";

export default function InvoiceCreateClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: customers = [], isPending } = useQuery({ queryKey: queryKeys.customers(""), queryFn: () => api.get("/customers") });
  const createInvoice = useMutation({
    mutationFn: (values) => api.post("/invoices", values),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      router.push(`/invoices/${result.invoice._id}`);
    },
  });
  if (isPending) return <PageLoading/>;

  return <div className="space-y-6"><Link href="/invoices" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft size={16}/>Back to invoices</Link><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">New billing record</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Create invoice</h1><p className="mt-1 text-sm text-slate-500">Add a customer and list each product or service.</p></div>{customers.length === 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Add a customer before creating an invoice. <Link className="font-bold underline" href="/customers">Go to customers</Link>.</div>}{createInvoice.isError && <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{getErrorMessage(createInvoice.error, "Unable to create invoice")}</div>}<InvoiceForm customers={customers} onSubmit={(values) => createInvoice.mutate(values)} onCancel={() => router.push("/invoices")} isSaving={createInvoice.isPending}/></div>;
}
