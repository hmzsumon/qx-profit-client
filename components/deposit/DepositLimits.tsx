"use client";

import {
  useListDepositChannelsQuery,
  type DepositChannel,
} from "@/redux/features/deposit/depositApi";

export function formatLimit(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 8 });
}

export function limitText(method?: DepositChannel) {
  if (!method || !method.minAmount || method.maxAmount == null) return "";
  const min = formatLimit(method.minAmount);
  return method.maxAmount > 0
    ? min + " - " + formatLimit(method.maxAmount) + " USDT"
    : min + " USDT minimum";
}

export function useDepositLimits(key: string) {
  const { currentData, isError, isLoading } = useListDepositChannelsQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 15000,
    },
  );
  const method = currentData?.find((m) => m.key === key && m.enabled);
  return {
    loading: isLoading,
    available: !isError && !!limitText(method),
    limits: limitText(method),
    min: method?.minAmount ?? 0,
    max: method?.maxAmount ?? 0,
  };
}

export function LimitNotice({ limits }: { limits: string }) {
  return (
    <div className="rounded-xl border border-emerald-600/40 bg-emerald-500/5 p-3 text-center text-sm text-emerald-100">
      <p className="font-semibold">Per deposit &middot; {limits}</p>
      <p className="mt-1 text-xs text-neutral-300">
        Send an amount within these limits for automatic credit.
      </p>
    </div>
  );
}
