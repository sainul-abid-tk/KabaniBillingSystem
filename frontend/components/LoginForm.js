"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, Mail, WalletCards } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import FormError from "@/components/ui/FormError";

const schema = z.object({
  email: z.email("Enter a valid email address").trim(),
  password: z.string().min(8, "Password must contain at least 8 characters"),
});

export default function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "admin@billingdemo.com", password: "Demo@12345" },
  });
  const login = useMutation({
    mutationFn: (values) => api.post("/auth/login", values),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.me, result.user);
      router.replace("/dashboard");
    },
  });

  return (
    <div className="min-h-screen bg-[#111a2e] lg:grid lg:grid-cols-[1.1fr_.9fr]">
      <section className="relative hidden overflow-hidden px-14 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"/><div className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"/>
        <div className="relative flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-500"><WalletCards size={23}/></span><span className="text-xl font-bold">Ledgerly</span></div>
        <div className="relative max-w-xl"><p className="mb-5 text-xs font-bold uppercase tracking-[.22em] text-blue-300">Simple billing. Clear business.</p><h1 className="text-5xl font-bold leading-[1.12] tracking-tight">A calmer way to manage your invoices.</h1><p className="mt-6 max-w-md text-base leading-7 text-slate-300">Stay on top of customers, billing and payments with a workspace built to keep everyday work simple.</p><div className="mt-10 grid max-w-md grid-cols-2 gap-3"><div className="rounded-2xl border border-white/10 bg-white/5 p-4"><p className="text-2xl font-bold">01</p><p className="mt-1 text-xs text-slate-400">One clear dashboard</p></div><div className="rounded-2xl border border-white/10 bg-white/5 p-4"><p className="text-2xl font-bold">02</p><p className="mt-1 text-xs text-slate-400">Real-time updates</p></div></div></div>
        <p className="relative text-xs text-slate-500">Mini Billing System · Technical Practical Assessment</p>
      </section>
      <section className="grid min-h-screen place-items-center bg-[#f7f8fc] px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><span className="inline-flex items-center gap-2 text-xl font-bold text-slate-900"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white"><WalletCards size={21}/></span>Ledgerly</span></div>
          <div className="card p-7 sm:p-9"><div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Welcome back</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Sign in to your account</h2><p className="mt-2 text-sm text-slate-500">Use your assessment demo account to continue.</p></div>
            <form onSubmit={handleSubmit((values) => login.mutate(values))} className="space-y-5" noValidate>
              <div><label className="label" htmlFor="email">Email address</label><div className="relative"><Mail className="pointer-events-none absolute left-3.5 top-3 text-slate-400" size={17}/><input id="email" type="email" autoComplete="username" className="field pl-10" placeholder="you@company.com" {...register("email")}/></div><FormError error={errors.email}/></div>
              <div><label className="label" htmlFor="password">Password</label><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3.5 top-3 text-slate-400" size={17}/><input id="password" type="password" autoComplete="current-password" className="field pl-10" placeholder="Enter your password" {...register("password")}/></div><FormError error={errors.password}/></div>
              {login.isError && <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{getErrorMessage(login.error, "Unable to sign in")}</div>}
              <button className="btn-primary w-full py-3" type="submit" disabled={login.isPending}>{login.isPending ? "Signing in…" : <>Sign in <ArrowRight size={17}/></>}</button>
            </form>
            <div className="mt-6 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-500"><strong className="text-slate-700">Demo account</strong><br/>admin@billingdemo.com · Demo@12345<br/><span className="mt-1 block">Change these credentials before public deployment.</span></div>
          </div>
          <p className="mt-5 text-center text-xs text-slate-400">Secure access · Billing workspace</p>
        </div>
      </section>
    </div>
  );
}
