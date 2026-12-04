import { Clock, RefreshCw } from "lucide-react";
import type { PaymentDetails } from "../lib/api";
import { StepIndicator } from "./StepIndicator";

interface ProcessingStateProps {
  payment: PaymentDetails;
  onRefresh: () => void;
  isRefreshing: boolean;
}

function formatCurrency(currency: string, amount: string): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `${currency} ${amount}`;
  return `${currency} ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ProcessingState({
  payment,
  onRefresh,
  isRefreshing,
}: ProcessingStateProps) {
  const receipt = payment.latestReceipt;

  return (
    <div className="space-y-6">
      <StepIndicator stage="processing" />

      <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <Clock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Payment Processing
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Your slip is awaiting merchant verification.
        </p>
      </div>

      <div className="text-center space-y-1.5 px-2">
        <p className="text-sm font-semibold text-slate-900">
          You&apos;re all set for now
        </p>
        <p className="text-xs text-slate-500">
          This link will update when your payment is verified.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? "Checking status..." : "Check status"}</span>
          </button>
        </div>
      </div>

      <section aria-labelledby="your-slip-heading" className="space-y-2.5">
        <h2
          id="your-slip-heading"
          className="text-xs font-semibold text-slate-700"
        >
          Your payment slip
        </h2>

        <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5">
          {receipt?.imageUrl ? (
            <a
              href={receipt.imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              <img
                src={receipt.imageUrl}
                alt={`Submitted slip for order ${payment.orderId}`}
                className="h-16 w-12 rounded-lg border border-slate-200 bg-slate-50 object-cover"
              />
            </a>
          ) : (
            <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-400">
              SLIP
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-sm font-bold text-slate-900">
              #{payment.orderId}
            </p>
            <p className="text-sm font-medium text-slate-700 tabular-nums">
              {formatCurrency(payment.currency, payment.amount)}
            </p>
            <p className="text-xs text-slate-500">Slip submitted</p>
          </div>
        </div>
      </section>
    </div>
  );
}
