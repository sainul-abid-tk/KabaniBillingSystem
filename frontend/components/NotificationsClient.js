"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, CheckCheck } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { formatDate } from "@/lib/format";
import { EmptyState, TableSkeleton } from "@/components/ui/Loading";

export default function NotificationsClient() {
  const queryClient = useQueryClient();
  const { data = [], isPending, isError, error } = useQuery({ queryKey: queryKeys.notifications, queryFn: () => api.get("/notifications") });
  const markRead = useMutation({ mutationFn: (id) => api.patch(`/notifications/${id}/read`, {}), onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications }) });
  return <div className="space-y-7"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Activity</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Notifications</h1><p className="mt-1 text-sm text-slate-500">Updates from your billing workspace.</p></div><section className="card overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-semibold text-slate-900">All notifications</h2><p className="mt-1 text-xs text-slate-500">{data.filter((item) => !item.readAt).length} unread</p></div><Bell size={19} className="text-slate-400"/></div>{isPending ? <TableSkeleton/> : isError ? <p className="p-5 text-sm text-rose-600">{getErrorMessage(error)}</p> : data.length === 0 ? <EmptyState title="You're all caught up" description="New invoice notifications will appear here."/> : <div className="divide-y divide-slate-100">{data.map((item) => <div key={item._id} className={`flex items-start justify-between gap-4 p-5 ${item.readAt ? "bg-white" : "bg-blue-50/40"}`}><div className="flex min-w-0 gap-3"><span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.readAt ? "bg-slate-100 text-slate-500" : "bg-blue-100 text-blue-700"}`}><Bell size={17}/></span><div><p className="text-sm font-semibold text-slate-900">{item.message}</p><p className="mt-1 text-xs text-slate-500">{formatDate(item.createdAt)}</p></div></div>{!item.readAt && <button onClick={() => markRead.mutate(item._id)} disabled={markRead.isPending} className="btn-secondary shrink-0 !px-3 !py-2"><Check size={15}/><span className="hidden sm:inline">Mark read</span></button>}</div>)}</div>}</section></div>;
}
