import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { AdminSessionProvider } from "@/lib/admin/session";

// The admin area runs in the browser only: it depends on the signed-in session.
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Administration — Prestige Living" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <AdminSessionProvider>
      <Outlet />
      <Toaster position="top-center" richColors />
    </AdminSessionProvider>
  );
}
