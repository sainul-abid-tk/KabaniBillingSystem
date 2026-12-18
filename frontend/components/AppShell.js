"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Users, ReceiptText, LogOut, Menu, WalletCards } from "lucide-react";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import NotificationBell from "@/components/NotificationBell";
import { useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/invoices", label: "Invoices", icon: ReceiptText },
];

export default function AppShell({ children }) {
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user } = useQuery({ queryKey: queryKeys.me, queryFn: () => api.get("/auth/me"), retry: false });
 const logout = useMutation({
  mutationFn: () => api.post("/auth/logout", {}),
  onSettled: () => {
    setLogoutDialogOpen(false);
    queryClient.clear();
    router.replace("/login");
  },
});

  return (
    <>
    <div className="min-h-screen bg-[#f7f8fc] lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#111a2e] px-5 py-6 text-white lg:flex">
        <Link href="/dashboard" className="mb-10 flex items-center gap-3 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500"><WalletCards size={22} /></span>
          <span><span className="block text-lg font-bold tracking-tight">Ledgerly</span><span className="text-xs text-slate-400">Billing workspace</span></span>
        </Link>
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-500">Workspace</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-blue-600 text-white shadow-lg shadow-blue-950/25" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}><Icon size={18} />{item.label}</Link>;
          })}
          <Link href="/notifications" className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${pathname.startsWith("/notifications") ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/5"}`}><Menu size={18} />Notifications</Link>
        </nav>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4"><p className="text-xs font-semibold text-white">Billing made simple</p><p className="mt-1 text-xs leading-5 text-slate-400">Keep customers, invoices and payments in one clear place.</p></div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-white lg:hidden"><WalletCards size={19}/></span>
            <div><p className="text-sm font-semibold text-slate-900">Good to see you{user?.name ? `, ${user.name.split(" ")[0]}` : ""}</p><p className="text-xs text-slate-500">Here’s your billing workspace</p></div>
          </div>
          <div className="flex items-center gap-3"><NotificationBell /><div className="hidden text-right sm:block"><p className="text-sm font-semibold text-slate-800">{user?.name || "Administrator"}</p><p className="text-xs text-slate-500">{user?.email || "Admin account"}</p></div><button onClick={() => setLogoutDialogOpen(true)} disabled={logout.isPending} title="Sign out" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"><LogOut size={17}/></button></div>
        </header>
        <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          {navigation.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${pathname.startsWith(item.href) ? "bg-blue-50 text-blue-700" : "text-slate-600"}`}><Icon size={15}/>{item.label}</Link>; })}
          <Link href="/notifications" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">Notifications</Link>
        </nav>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-7 md:px-8 md:py-9">{children}</main>
      </div>
    </div>
            <ConfirmDialog
  open={logoutDialogOpen}
  title="Sign out?"
  description="Are you sure you want to sign out of your billing workspace?"
  confirmLabel="Yes, sign out"
  cancelLabel="Stay logged in"
  onCancel={() => setLogoutDialogOpen(false)}
  onConfirm={() => logout.mutate()}
  isLoading={logout.isPending}
/>
            </>
  );
}
