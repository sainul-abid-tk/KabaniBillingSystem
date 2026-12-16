"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, Users, X } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import CustomerForm from "@/components/CustomerForm";
import { EmptyState, TableSkeleton } from "@/components/ui/Loading";

export default function CustomersClient() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => queryKeys.customers(search.trim()), [search]);
  const { data = [], isPending, isError, error } = useQuery({
    queryKey,
    queryFn: () => api.get("/customers", { params: search.trim() ? { search: search.trim() } : {} }),
  });
  const saveCustomer = useMutation({
    mutationFn: (values) => editing ? api.put(`/customers/${editing._id}`, values) : api.post("/customers", values),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customers"] }); queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }); setModalOpen(false); setEditing(null); setNotice(editing ? "Customer updated successfully" : "Customer added successfully"); },
  });
  const deleteCustomer = useMutation({
    mutationFn: (id) => api.delete(`/customers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customers"] }); setNotice("Customer deleted successfully"); },
  });

  function openCreate() { setEditing(null); setModalOpen(true); }
  function openEdit(customer) { setEditing(customer); setModalOpen(true); }
  function closeModal() { setModalOpen(false); setEditing(null); saveCustomer.reset(); }

  return <div className="space-y-7">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Relationships</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Customers</h1><p className="mt-1 text-sm text-slate-500">Manage the people and businesses you bill.</p></div><button onClick={openCreate} className="btn-primary"><Plus size={17}/>Add customer</button></div>
    {notice && <div role="status" className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16}/></button></div>}
    <section className="card overflow-hidden"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">Customer directory</h2><p className="mt-1 text-xs text-slate-500">{data.length} customer{data.length === 1 ? "" : "s"}</p></div><div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-3 text-slate-400" size={16}/><input className="field pl-9" placeholder="Search name or email…" value={search} onChange={(event) => setSearch(event.target.value)}/></div></div>
      {isPending ? <TableSkeleton/> : isError ? <div className="p-6 text-sm text-rose-600">{getErrorMessage(error, "Unable to load customers")}</div> : data.length === 0 ? <EmptyState title="No customers found" description={search ? "Try a different search term." : "Add your first customer to start creating invoices."} action={!search && <button onClick={openCreate} className="btn-primary"><Plus size={16}/>Add customer</button>}/> : <div className="overflow-x-auto"><table className="w-full min-w-[650px]"><thead className="bg-slate-50/80"><tr><th className="table-head">Customer</th><th className="table-head">Email</th><th className="table-head">Phone</th><th className="table-head">Added</th><th className="table-head text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{data.map((customer) => <tr key={customer._id} className="hover:bg-slate-50/70"><td className="table-cell"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">{customer.name?.slice(0,1)?.toUpperCase()}</span><span className="font-semibold text-slate-900">{customer.name}</span></div></td><td className="table-cell">{customer.email}</td><td className="table-cell">{customer.phone || "—"}</td><td className="table-cell">{new Date(customer.createdAt).toLocaleDateString("en-IN")}</td><td className="table-cell"><div className="flex justify-end gap-2"><button onClick={() => openEdit(customer)} className="btn-secondary !px-3 !py-2" aria-label={`Edit ${customer.name}`}><Pencil size={15}/></button><button onClick={() => { if (window.confirm(`Delete ${customer.name}?`)) deleteCustomer.mutate(customer._id); }} className="btn-danger !px-3 !py-2" aria-label={`Delete ${customer.name}`} disabled={deleteCustomer.isPending}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>}
    </section>
    {modalOpen && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}><div role="dialog" aria-modal="true" aria-labelledby="customer-modal-title" className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-start justify-between"><div><h2 id="customer-modal-title" className="text-xl font-bold text-slate-900">{editing ? "Edit customer" : "Add customer"}</h2><p className="mt-1 text-sm text-slate-500">Customer details are used on invoices.</p></div><button onClick={closeModal} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={18}/></button></div>{saveCustomer.isError && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{getErrorMessage(saveCustomer.error)}</p>}<CustomerForm initialValues={editing || undefined} onSubmit={(values) => saveCustomer.mutate(values)} onCancel={closeModal} isSaving={saveCustomer.isPending}/></div></div>}
  </div>;
}
