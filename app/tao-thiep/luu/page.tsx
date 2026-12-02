import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SaveDraftPageClient } from "@/components/create/SaveDraftPageClient";
import { AUTH0_EMAIL_CLAIM, SITE_NAME } from "@/config/site";
import { getAuth0 } from "@/lib/auth0";
import { buildLoginHref } from "@/lib/auth-url";
import { isEmbeddedInAppBrowser } from "@/lib/export-boarding-pass";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Đang lưu thiệp cưới | ${SITE_NAME}`,
  robots: { index: false, follow: false },
};

export default async function SaveDraftPage() {
  const session = await getAuth0().getSession();
  if (!session) {
    const ua = (await headers()).get("user-agent") ?? "";
    redirect(
      buildLoginHref("/tao-thiep/luu", {
        inAppBrowser: isEmbeddedInAppBrowser(ua),
      }),
    );
  }

  const userObj = session.user as Record<string, unknown> | undefined;
  const rawEmail = userObj?.email ?? userObj?.[AUTH0_EMAIL_CLAIM];
  const userEmail = typeof rawEmail === "string" && rawEmail.trim() ? rawEmail.trim() : null;

  return <SaveDraftPageClient userEmail={userEmail} />;
}

