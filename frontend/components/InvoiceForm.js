"use client";

import { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { formatMoney, paiseToRupeesInput, rupeesToPaise } from "@/lib/format";
import FormError from "@/components/ui/FormError";

const schema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  dueDate: z.string().optional(),
  items: z.array(z.object({
    description: z.string().trim().min(1, "Description is required").max(250),
    quantity: z.coerce.number().int("Quantity must be a whole number").min(1, "Minimum quantity is 1").max(100000),
    unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid amount with up to 2 decimals"),
  })).min(1, "Add at least one line item").max(50),
});

function initialItem() { return { description: "", quantity: 1, unitPrice: "0.00" }; }

export default function InvoiceForm({ customers, initialInvoice, onSubmit, onCancel, isSaving }) {
  const defaultValues = useMemo(() => initialInvoice ? {
    customerId: String(initialInvoice.customerId?._id || initialInvoice.customerId || ""),
    dueDate: initialInvoice.dueDate ? new Date(initialInvoice.dueDate).toISOString().slice(0,10) : "",
    items: initialInvoice.items.map((item) => ({ description: item.description, quantity: item.quantity, unitPrice: paiseToRupeesInput(item.unitPricePaise) })),
  } : { customerId: "", dueDate: "", items: [initialItem()] }, [initialInvoice]);
  const { register, control, handleSubmit, watch, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const values = watch("items");
  useEffect(() => reset(defaultValues), [defaultValues, reset]);

  const totalPaise = (values || []).reduce((sum, item) => {
    try { return sum + (Number(item.quantity || 0) * rupeesToPaise(item.unitPrice || "0")); }
    catch { return sum; }
  }, 0);

  function submit(values) {
    const payload = {
      customerId: values.customerId,
      dueDate: values.dueDate || null,
      items: values.items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPricePaise: rupeesToPaise(item.unitPrice),
      })),
    };
    onSubmit(payload);
  }

  return <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
    <section className="card p-5 sm:p-6"><div className="mb-5"><h2 className="font-semibold text-slate-900">Invoice information</h2><p className="mt-1 text-xs text-slate-500">Choose who you are billing and when payment is due.</p></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="customerId">Customer *</label><select id="customerId" className="field" {...register("customerId")}><option value="">Select a customer</option>{customers.map((customer) => <option key={customer._id} value={customer._id}>{customer.name} · {customer.email}</option>)}</select><FormError error={errors.customerId}/></div><div><label className="label" htmlFor="dueDate">Due date</label><input id="dueDate" type="date" className="field" {...register("dueDate")}/><FormError error={errors.dueDate}/></div></div></section>
    <section className="card overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 p-5 sm:px-6"><div><h2 className="font-semibold text-slate-900">Line items</h2><p className="mt-1 text-xs text-slate-500">Add products or services included in this invoice.</p></div><button type="button" onClick={() => append(initialItem())} className="btn-secondary !px-3 !py-2"><Plus size={15}/>Add row</button></div>
      <div className="space-y-4 p-5 sm:p-6">{fields.map((field, index) => <div key={field.id} className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-[minmax(0,1fr)_100px_150px_40px] sm:items-start"><div><label className="label" htmlFor={`description-${index}`}>Description *</label><input id={`description-${index}`} className="field bg-white" placeholder="Product or service" {...register(`items.${index}.description`)}/><FormError error={errors.items?.[index]?.description}/></div><div><label className="label" htmlFor={`quantity-${index}`}>Qty *</label><input id={`quantity-${index}`} type="number" min="1" step="1" className="field bg-white" {...register(`items.${index}.quantity`)}/><FormError error={errors.items?.[index]?.quantity}/></div><div><label className="label" htmlFor={`price-${index}`}>Unit price (₹) *</label><input id={`price-${index}`} type="number" min="0" step="0.01" className="field bg-white" placeholder="0.00" {...register(`items.${index}.unitPrice`)}/><FormError error={errors.items?.[index]?.unitPrice}/></div><div className="flex items-end"><button type="button" onClick={() => remove(index)} disabled={fields.length === 1} className="grid h-10 w-10 place-items-center rounded-xl text-rose-500 hover:bg-rose-50 disabled:text-slate-300" aria-label={`Remove item ${index + 1}`}><Trash2 size={17}/></button></div></div>)}{errors.items?.root?.message && <FormError error={errors.items.root}/>}</div>
      <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><p className="text-xs text-slate-500">Invoice total</p><p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{formatMoney(totalPaise)}</p><p className="mt-1 text-xs text-slate-400">Final amount is recalculated and validated by the server.</p></div><div className="flex gap-2"><button type="button" onClick={onCancel} className="btn-secondary">Cancel</button><button type="submit" disabled={isSaving || customers.length === 0} className="btn-primary">{isSaving ? "Saving…" : initialInvoice ? "Save invoice" : "Create invoice"}</button></div></div>
    </section>
  </form>;
}
