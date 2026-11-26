import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, getAuthSession } from "@/lib/auth";
import { LoginClient } from "@/components/auth/LoginClient";

export default async function LoginPage() {
  const [rawSession, validSession] = await Promise.all([
    getServerSession(authOptions),
    getAuthSession(),
  ]);

  if (validSession?.user) {
    redirect(validSession.user.role === "admin" ? "/admin" : "/daftar");
  }

  const staleSession = Boolean(rawSession?.user && !validSession);

  return <LoginClient staleSession={staleSession} />;
}
