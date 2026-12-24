import { Shell } from "@/components/shell";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell panel="admin" viewer={await requireAdmin()}>
      {children}
    </Shell>
  );
}
