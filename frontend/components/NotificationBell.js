"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export default function NotificationBell() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState("");
  const { data = [] } = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => api.get("/notifications"),
    retry: false,
  });
  const unread = data.filter((item) => !item.readAt).length;

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, {
      path: "/socket.io",
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socket.on("notification:new", (notification) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      setToast(notification.message || "You have a new notification");
      window.setTimeout(() => setToast(""), 4500);
    });

    socket.on("connect_error", (error) => {
      console.warn("Notification socket connection:", error.message);
    });

    return () => socket.disconnect();
  }, [queryClient]);

  return (
    <>
      <Link href="/notifications" aria-label={`Notifications, ${unread} unread`} className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
      </Link>
      {toast && <div role="status" className="fixed right-5 top-5 z-[100] flex max-w-sm items-start gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl"><CheckCheck size={18} className="mt-0.5 shrink-0 text-emerald-300" /><span>{toast}</span></div>}
    </>
  );
}
