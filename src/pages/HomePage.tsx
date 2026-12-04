import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Receipt } from "lucide-react";

export function HomePage() {
  const inputId = useId();
  const navigate = useNavigate();
  const [paymentId, setPaymentId] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = paymentId.trim();
    if (!trimmed) return;
    void navigate(`/slip_upload/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="min-h-screen bg-slate-100 sm:py-10 sm:px-4">
      <div className="mx-auto flex min-h-screen w-full max-w-105 flex-col justify-between bg-white sm:min-h-135 sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-sm">
        <header className="border-b border-slate-100 px-5 py-4">
          <span className="text-[15px] font-bold tracking-tight text-slate-900">
            eMerchantLK Receipt Portal
          </span>
        </header>

        <main className="flex-1 px-5 py-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Receipt className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Open a Payment Link
            </h1>
            <p className="text-sm text-slate-500">
              Paste a Payment ID or Order ID created in Merchant Web to open its{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-800">
                /slip_upload/PaymentID
              </code>{" "}
              checkout view.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={inputId}
                className="text-sm font-medium text-slate-800"
              >
                Payment ID or Order ID
              </label>
              <input
                id={inputId}
                type="text"
                required
                placeholder="e.g. pay_a1b2c3d4e5f6 or ORD-8921"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </main>

        <footer className="px-5 py-5 text-center text-xs text-slate-500">
          Powered by{" "}
          <strong className="font-semibold text-slate-800">eMerchantLK</strong>
        </footer>
      </div>
    </div>
  );
}
