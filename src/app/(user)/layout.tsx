import { Shell } from "@/components/shell";
import { requireUser } from "@/lib/auth";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell panel="user" viewer={await requireUser()}>
      {children}
    </Shell>
  );
}
