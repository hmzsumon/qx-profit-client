"use client";

import {
  useDepositWithBinanceMutation,
  useGetBinancePayInfoQuery,
} from "@/redux/features/deposit/depositApi";
import { LimitNotice, useDepositLimits } from "@/components/deposit/DepositLimits";
import { Copy, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { FiArrowLeft } from "react-icons/fi";

export default function BinancePaymentPage() {
  const router = useRouter();
  const { loading, limits, available, min, max } = useDepositLimits("binance-payment");
  const { data: info, isError, isFetching } = useGetBinancePayInfoQuery(undefined, {
    refetchOnMountOrArgChange: true, pollingInterval: 30000, skip: false,
  });
  const receiverId = info?.receiverId || "";

  const [amount, setAmount] = useState("");
  const [orderId, setOrderId] = useState("");
  const [depositWithBinance, { isLoading }] = useDepositWithBinanceMutation();

  const submit = async () => {
    const amt = Number(amount);
    if (!amount || !orderId.trim())
      return toast.error("Amount and Binance Order ID or Transaction ID are required");
    if (!Number.isFinite(amt) || amt <= 0)
      return toast.error("Enter a valid amount");
    if (!available || amt < min || (max > 0 && amt > max))
      return toast.error("Deposit limits are " + limits + ". If you already paid, contact support.");
    try {
      const res = await depositWithBinance({
        amount: amt,
        orderId: orderId.trim(),
      }).unwrap();

      if (res?.autoApproved) toast.success("Payment verified and credited.");
      else toast(res?.deposit?.requiresReview
        ? "Payment received. Please contact support for review."
        : "Checking your payment automatically. You can follow it in History.", { duration: 6000 });
      router.push("/deposit-history");
    } catch (e: any) {
      toast.error(e?.data?.error || e?.data?.message || "Submit failed");
    }
  };

  if (!available || isError || !info) {
    return <div className="p-6 text-center text-sm">
      {loading || isFetching ? "Checking availability…" : "Binance Pay is currently unavailable."}
      <Link href="/deposit" className="mt-4 block text-emerald-400">Back to deposit methods</Link>
    </div>;
  }

  return (
    <main className="min-h-screen bg-[#0b0e11] text-white">
      <div className="mx-auto w-full max-w-md px-4 py-5">
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300"
          >
            <FiArrowLeft />
          </button>
          <Link
            href="/deposit-history"
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-neutral-950"
          >
            History
          </Link>
        </div>

        <div className="mb-4 flex items-center justify-center gap-2">
          <span className="text-lg font-bold uppercase tracking-[0.14em] text-[#F0B90B]">
            Binance Pay
          </span>
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
          <LimitNotice limits={limits} />
          <h1 className="mt-4 text-center text-sm text-neutral-300">
            Scan with the Binance app to pay
          </h1>

          <div className="mt-5 flex justify-center">
            <div className="rounded-xl bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/deposit/binance-qr.png"
                alt="Binance Pay QR"
                className="h-[220px] w-[220px] object-contain"
              />
            </div>
          </div>

          {receiverId && (
            <button
              onClick={() => {
                navigator.clipboard?.writeText(receiverId).catch(() => {});
                toast.success("Binance ID copied");
              }}
              className="mx-auto mt-3 flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-300"
            >
              Binance Pay ID: <span className="font-semibold">{receiverId}</span>
              <Copy size={13} />
            </button>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.16em] text-neutral-500">
                Amount (USDT)
              </label>
              <input
                type="number"
                min={min}
                max={max || undefined}
                step="0.00000001"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter the exact amount you paid"
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white outline-none focus:border-neutral-600"
              />
              <p className="mt-1 text-[11px] text-neutral-500">
                Pay the exact amount, then submit your Binance Order ID or Transaction ID.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.16em] text-neutral-500">
                Binance Order ID or Transaction ID
              </label>
              <input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Paste the Binance Order ID or Transaction ID"
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white outline-none focus:border-neutral-600"
              />
            </div>

            <div className="rounded-xl border border-[#F0B90B]/20 bg-[#F0B90B]/10 px-4 py-3 text-xs leading-5 text-neutral-200">
              <span className="font-semibold text-[#F0B90B]">Note:</span> After
              paying in the Binance app, copy the payment ID from the
              receipt and submit it here. Your balance is credited automatically
              once the payment is verified.
            </div>

            <button
              onClick={submit}
              disabled={isLoading}
              className="flex w-full items-center justify-center rounded-xl bg-[#F0B90B] px-4 py-3 text-sm font-extrabold uppercase tracking-[0.12em] text-black disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing…
                </>
              ) : (
                "Submit payment"
              )}
            </button>
          </div>
        </div>
      </div>

    </main>
  );
}
