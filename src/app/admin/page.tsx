import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

async function AdminPageInner() {
  await connection();
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return <AdminDashboard dbConfigured={isDatabaseConfigured()} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh w-full bg-[#FFF8FB] flex items-center justify-center text-[#D6336C] font-serif italic text-lg">
          Loading private studio...
        </div>
      }
    >
      <AdminPageInner />
    </Suspense>
  );
}
