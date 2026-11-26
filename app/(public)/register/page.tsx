import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { RegisterClient } from "@/components/auth/RegisterClient";

export default async function RegisterPage() {
  const session = await getAuthSession();
  if (session?.user) {
    redirect(session.user.role === "admin" ? "/admin" : "/daftar");
  }

  return <RegisterClient />;
}
