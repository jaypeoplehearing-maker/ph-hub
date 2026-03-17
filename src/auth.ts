import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { prisma } from "@/lib/prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    MicrosoftEntraID({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AZURE_AD_TENANT_ID!,
      issuer: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/v2.0`,
      authorization: {
        url: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/oauth2/v2.0/authorize`,
        params: { scope: "openid profile email" },
      },
      token: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/oauth2/v2.0/token`,
      userinfo: "https://graph.microsoft.com/oidc/userinfo",
    }),
  ],
  callbacks: {
    async signIn({ profile }) {
      const email = profile?.email ?? "";
      // Enforce @peoplehearing.com domain — reject everything else immediately
      if (!email.endsWith("@peoplehearing.com")) {
        return false;
      }
      return true;
    },
    async jwt({ token, account, profile }) {
      if (account && profile?.email) {
        // First sign-in: upsert StaffUser record
        const staff = await prisma.staffUser.upsert({
          where: { email: profile.email },
          update: {
            lastLoginAt: new Date(),
            displayName: (profile.name as string) ?? undefined,
          },
          create: {
            email: profile.email,
            displayName: (profile.name as string) ?? undefined,
            role: "read_only",
          },
        });
        token.role = staff.role;
        token.staffId = staff.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.staffId = token.staffId as number;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
});
