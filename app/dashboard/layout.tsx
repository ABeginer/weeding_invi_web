import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH0_EMAIL_CLAIM } from "@/config/site";
import { getAuth0 } from "@/lib/auth0";
import { buildLoginHref } from "@/lib/auth-url";
import { isEmbeddedInAppBrowser } from "@/lib/export-boarding-pass";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { TemplateFontScope } from "@/components/theme/TemplateFontScope";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quản lý thiệp cưới",
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getAuth0().getSession();
  if (!session) {
    const ua = (await headers()).get("user-agent") ?? "";
    redirect(
      buildLoginHref("/dashboard", {
        inAppBrowser: isEmbeddedInAppBrowser(ua),
      }),
    );
  }

  const userObj = session.user as Record<string, unknown> | undefined;
  const rawEmail = userObj?.email ?? userObj?.[AUTH0_EMAIL_CLAIM];
  const userEmail = typeof rawEmail === "string" ? rawEmail : null;

  return (
    <TemplateFontScope>
      <DashboardShell userEmail={userEmail}>{children}</DashboardShell>
    </TemplateFontScope>
  );
}

