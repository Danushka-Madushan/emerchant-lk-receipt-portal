import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { getPaymentDetails, type PaymentDetails } from "../lib/api";
import { UploadState } from "../components/UploadState";
import { ProcessingState } from "../components/ProcessingState";
import { VerifiedState } from "../components/VerifiedState";

function formatRemaining(expiresAt: string | null, nowMs: number): string {
  if (!expiresAt) return "15:00";
  const diffSec = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  if (diffSec <= 0) return "Expired";
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SlipUploadPage() {
  const { paymentId } = useParams<{ paymentId: string }>();
  return <SlipUploadContent key={paymentId ?? "missing"} paymentId={paymentId} />;
}

function SlipUploadContent({ paymentId }: { paymentId?: string }) {
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(paymentId));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    paymentId ? null : "Missing Payment ID in URL."
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchPayment = useCallback(
    async (silent = false) => {
      if (!paymentId) {
        setError("Missing Payment ID in URL.");
        setIsLoading(false);
        return;
      }

      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const details = await getPaymentDetails(paymentId);
        setPayment(details);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load payment details."
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [paymentId]
  );

  useEffect(() => {
    if (!paymentId) return;
    let cancelled = false;

    void (async () => {
      try {
        const details = await getPaymentDetails(paymentId);
        if (!cancelled) {
          setPayment(details);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load payment details."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [paymentId]);

  const paymentStatus = payment?.status;

  // Countdown tick for State 1 Stock Held badge
  useEffect(() => {
    if (paymentStatus !== "PENDING" && paymentStatus !== "REJECTED") {
      return;
    }
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [paymentStatus]);

  // Poll payment status in State 2 so State 3 updates automatically on merchant approval
  useEffect(() => {
    if (paymentStatus !== "PROCESSING") return;
    const interval = setInterval(() => {
      if (!document.hidden) {
        void fetchPayment(true);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [paymentStatus, fetchPayment]);

  // Update SPA document title cleanly per state
  useEffect(() => {
    if (!payment) {
      document.title = "Pay by Bank Transfer | eMerchantLK";
      return;
    }
    if (payment.status === "VERIFIED") {
      document.title = `Order Verified #${payment.orderId} | ${payment.merchantName}`;
    } else if (payment.status === "PROCESSING") {
      document.title = `Payment Processing #${payment.orderId} | ${payment.merchantName}`;
    } else {
      document.title = `Pay Order #${payment.orderId} | ${payment.merchantName}`;
    }
  }, [payment]);

  const showHoldBadge =
    payment && (payment.status === "PENDING" || payment.status === "REJECTED");
  const holdText = showHoldBadge
    ? formatRemaining(payment.stockHoldExpiresAt, nowMs)
    : null;

  return (
    <div className="min-h-screen bg-slate-100 sm:py-6 sm:px-4">
      <div className="mx-auto flex min-h-screen w-full max-w-105 flex-col bg-white sm:min-h-190 sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <span className="text-[15px] font-bold tracking-tight text-slate-900">
            {payment?.merchantName ?? "eMerchantLK"}
          </span>

          {holdText && (
            <span className="inline-flex items-center rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 tabular-nums">
              {holdText === "Expired" ? "Hold Expired" : `Stock Held: ${holdText}`}
            </span>
          )}
        </header>

        <main className="flex-1 px-5 py-5">
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <span className="visually-hidden">Loading payment details</span>
              <div className="h-7 w-52 rounded-lg bg-slate-200" />
              <div className="h-4 w-28 rounded bg-slate-100" />
              <div className="h-32 rounded-xl border border-slate-200 bg-slate-50" />
              <div className="h-48 rounded-xl border border-slate-200 bg-slate-50" />
              <div className="h-32 rounded-xl border border-dashed border-slate-200 bg-slate-50" />
            </div>
          ) : error || !payment ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center space-y-3">
              <AlertCircle
                className="mx-auto h-8 w-8 text-rose-600"
                aria-hidden="true"
              />
              <h1 className="text-base font-bold text-rose-900">
                Payment Link Unavailable
              </h1>
              <p className="text-xs text-rose-800">
                {error ?? "This payment link could not be loaded."}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void fetchPayment(false)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <Link
                  to="/"
                  className="inline-flex min-h-9 items-center rounded-lg border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Enter another Payment ID
                </Link>
              </div>
            </div>
          ) : payment.status === "VERIFIED" ? (
            <VerifiedState payment={payment} />
          ) : payment.status === "PROCESSING" ? (
            <ProcessingState
              payment={payment}
              onRefresh={() => void fetchPayment(true)}
              isRefreshing={isRefreshing}
            />
          ) : (
            <UploadState
              payment={payment}
              onSubmitted={(updated) => setPayment(updated)}
            />
          )}
        </main>

        <footer className="px-5 py-5 text-center text-xs text-slate-500">
          Powered by{" "}
          <strong className="font-semibold text-slate-800">eMerchantLK</strong>
        </footer>
      </div>
    </div>
  );
}
