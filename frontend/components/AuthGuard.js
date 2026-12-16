"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { PageLoading } from "@/components/ui/Loading";

export default function AuthGuard({ children }) {
  const router = useRouter();
  const { data: user, isPending, isError } = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.get("/auth/me"),
    retry: false,
  });

  useEffect(() => {
    if (isError) router.replace("/login");
  }, [isError, router]);

  useEffect(() => {
    const handler = () => router.replace("/login");
    window.addEventListener("billing:unauthorized", handler);
    return () => window.removeEventListener("billing:unauthorized", handler);
  }, [router]);

  if (isPending || isError || !user) return <PageLoading />;
  return children;
}
