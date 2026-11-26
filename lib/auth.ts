import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;

        if (!email || !password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.is_active) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: String(user.id),
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
};

export async function getAuthSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return null;
  }

  const userId = Number(session.user.id);
  if (!Number.isInteger(userId)) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      is_active: true,
    },
  });

  if (!dbUser || !dbUser.is_active) {
    return null;
  }

  return {
    ...session,
    user: {
      ...session.user,
      id: String(dbUser.id),
      email: dbUser.email,
      role: dbUser.role,
    },
  };
}

export async function checkAdminApiAuth() {
  const session = await getAuthSession();
  if (!session?.user) {
    return { ok: false as const, status: 401, error: "Unauthorized" };
  }
  if (session.user.role !== "admin") {
    return {
      ok: false as const,
      status: 403,
      error: "Forbidden: Khusus admin.",
    };
  }
  return { ok: true as const, session };
}

export async function getCurrentPendaftar() {
  const session = await getAuthSession();
  if (!session?.user || session.user.role !== "pendaftar") {
    return null;
  }

  const userId = Number(session.user.id);
  if (!Number.isInteger(userId)) {
    return null;
  }

  const pendaftar = await prisma.pendaftar.findUnique({
    where: { user_id: userId },
  });

  if (!pendaftar) {
    return null;
  }

  return { session, pendaftar };
}
