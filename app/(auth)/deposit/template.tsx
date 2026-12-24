"use client";

import { useLazyCheckDepositAccessQuery } from "@/redux/features/deposit/depositApi";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

// Next can restore a prefetched route without calling middleware again.
// Verify the current session before mounting any payment component.
export default function DepositAccess({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [check] = useLazyCheckDepositAccessQuery();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const result = await check().unwrap();
        if (!active) return;
        if (result.approved === true) {
          setAllowed(true);
          return;
        }
      } catch {
        if (!active) return;
      }
      setAllowed(false);
      router.replace("/kyc");
    }
    void verify();
    const timer = setInterval(verify, 30000);
    window.addEventListener("focus", verify);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", verify);
    };
  }, [check, router]);
  return allowed ? (
    children
  ) : (
    <p role="status" className="p-6 text-sm text-neutral-300">
      Checking KYC approval...
    </p>
  );
}
