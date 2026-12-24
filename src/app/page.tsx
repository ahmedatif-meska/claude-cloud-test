import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export default async function Home() {
  const viewer = await requireUser();
  redirect(viewer.role === "admin" ? "/admin" : "/dashboard");
}
