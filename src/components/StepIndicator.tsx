import { Check } from "lucide-react";

interface StepIndicatorProps {
  stage: "processing" | "verified";
}

export function StepIndicator({ stage }: StepIndicatorProps) {
  const isVerified = stage === "verified";

  return (
    <nav aria-label="Payment progress" className="py-2">
      <ol className="flex items-start justify-between">
        {/* Step 1: Payment */}
        <li className="flex flex-col items-center gap-1.5">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white ${
              isVerified ? "bg-emerald-600" : "bg-blue-600"
            }`}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
          <span
            className={`text-xs font-medium ${
              isVerified ? "text-emerald-700" : "text-slate-600"
            }`}
          >
            Payment
          </span>
        </li>

        {/* Connector 1 -> 2 */}
        <li
          aria-hidden="true"
          className={`mt-3.5 h-0.5 flex-1 mx-2 rounded ${
            isVerified ? "bg-emerald-600" : "bg-blue-600"
          }`}
        />

        {/* Step 2: Processing */}
        <li
          className="flex flex-col items-center gap-1.5"
          aria-current={!isVerified ? "step" : undefined}
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white ${
              isVerified ? "bg-emerald-600" : "bg-blue-600"
            }`}
          >
            {isVerified ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              "2"
            )}
          </span>
          <span
            className={`text-xs font-semibold ${
              isVerified ? "text-emerald-700" : "text-blue-600"
            }`}
          >
            Processing
          </span>
        </li>

        {/* Connector 2 -> 3 */}
        <li
          aria-hidden="true"
          className={`mt-3.5 h-0.5 flex-1 mx-2 rounded ${
            isVerified ? "bg-emerald-600" : "bg-slate-200"
          }`}
        />

        {/* Step 3: Verified */}
        <li
          className="flex flex-col items-center gap-1.5"
          aria-current={isVerified ? "step" : undefined}
        >
          {isVerified ? (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
              <Check className="h-4 w-4" aria-hidden="true" />
            </span>
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-medium text-slate-500">
              3
            </span>
          )}
          <span
            className={`text-xs ${
              isVerified
                ? "font-semibold text-emerald-700"
                : "font-medium text-slate-500"
            }`}
          >
            Verified
          </span>
        </li>
      </ol>
    </nav>
  );
}
