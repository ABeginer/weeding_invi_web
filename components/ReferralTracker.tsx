"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

const REFERRAL_COOKIE_NAME = "inviwedd_ref";
const REFERRAL_CODE_RE = /^[a-zA-Z0-9_-]{2,32}$/;
const REFERRAL_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function ReferralCookieWriter() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const rawRef = searchParams.get("ref")?.trim();
    if (!rawRef || !REFERRAL_CODE_RE.test(rawRef)) return;

    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";

    document.cookie = `${REFERRAL_COOKIE_NAME}=${encodeURIComponent(rawRef)}; Path=/; Max-Age=${REFERRAL_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  }, [searchParams]);

  return null;
}

export function ReferralTracker() {
  return (
    <Suspense fallback={null}>
      <ReferralCookieWriter />
    </Suspense>
  );
}
