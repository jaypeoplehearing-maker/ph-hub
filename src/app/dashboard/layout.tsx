import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "radial-gradient(ellipse at 15% 60%, rgba(41,169,225,0.07) 0%, transparent 50%), radial-gradient(ellipse at 85% 10%, rgba(41,169,225,0.05) 0%, transparent 40%), linear-gradient(180deg, #0a111e 0%, #0d1829 100%)" }}>
      <Sidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
