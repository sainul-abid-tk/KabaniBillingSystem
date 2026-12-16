"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import FormError from "@/components/ui/FormError";

const schema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters").max(120),
  email: z.email("Enter a valid email address").trim(),
  phone: z.string().trim().max(30, "Phone number is too long").optional().or(z.literal("")),
});

export default function CustomerForm({ initialValues, onSubmit, onCancel, isSaving }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues || { name: "", email: "", phone: "" },
  });
  useEffect(() => reset(initialValues || { name: "", email: "", phone: "" }), [initialValues, reset]);

  return <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
    <div><label htmlFor="customer-name" className="label">Customer name *</label><input id="customer-name" className="field" placeholder="Example: Acme Technologies" {...register("name")}/><FormError error={errors.name}/></div>
    <div><label htmlFor="customer-email" className="label">Email address *</label><input id="customer-email" type="email" className="field" placeholder="accounts@company.com" {...register("email")}/><FormError error={errors.email}/></div>
    <div><label htmlFor="customer-phone" className="label">Phone number</label><input id="customer-phone" className="field" placeholder="Optional" {...register("phone")}/><FormError error={errors.phone}/></div>
    <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button><button type="submit" className="btn-primary" disabled={isSaving}>{isSaving ? "Saving…" : initialValues ? "Save changes" : "Add customer"}</button></div>
  </form>;
}
