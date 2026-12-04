import { Check } from "lucide-react";
import type { PaymentDetails } from "../lib/api";
import { StepIndicator } from "./StepIndicator";

interface VerifiedStateProps {
  payment: PaymentDetails;
}

function formatCurrency(currency: string, amount: string): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `${currency} ${amount}`;
  return `${currency} ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function VerifiedState({ payment }: VerifiedStateProps) {
  return (
    <div className="space-y-5">
      <StepIndicator stage="verified" />

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-5 py-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="h-7 w-7 stroke-[2.5]" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-emerald-900 leading-snug">
          Order Verified — Preparing Dispatch
        </h1>
        <p className="mt-1.5 text-sm text-emerald-800">
          Thank you! Your payment is confirmed.
        </p>
      </div>

      <section
        aria-labelledby="delivery-tracking-heading"
        className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
      >
        <div>
          <h2
            id="delivery-tracking-heading"
            className="text-base font-semibold text-slate-900"
          >
            Delivery &amp; Tracking
          </h2>
          <p className="text-xs text-slate-500">Order #{payment.orderId}</p>
        </div>

        <dl className="space-y-2.5 pt-1">
          <div>
            <dt className="text-xs text-slate-500">Courier name</dt>
            <dd className="mt-0.5 text-sm font-bold text-slate-900">
              {payment.courierName || "Local Express"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Tracking number</dt>
            <dd className="mt-0.5 text-sm font-bold text-slate-900">
              {payment.trackingNumber || "Awaiting assignment"}
            </dd>
          </div>
        </dl>

        <div className="flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs text-slate-500">Order Total</p>
            <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(payment.currency, payment.amount)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Paid</span>
          </span>
        </div>
      </section>

      <p className="px-4 text-center text-xs text-slate-500">
        Tracking details will appear here once your order is dispatched.
      </p>
    </div>
  );
}
