import { useEffect, useId, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  FileCheck2,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  saveReceiptToMerchantApi,
  verifyReceiptWithOcr,
  type PaymentDetails,
} from "../lib/api";
import { prepareReceiptFile, type PreparedReceipt } from "../lib/pdfToImage";
import { CopyAccountButton } from "./CopyAccountButton";

interface UploadStateProps {
  payment: PaymentDetails;
  onSubmitted: (updated: PaymentDetails) => void;
}

function formatCurrency(currency: string, amount: string): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `${currency} ${amount}`;
  return `${currency} ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function UploadState({ payment, onSubmitted }: UploadStateProps) {
  const fileInputId = useId();
  const [prepared, setPrepared] = useState<PreparedReceipt | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [submittingPhase, setSubmittingPhase] = useState<
    "idle" | "ocr" | "saving"
  >("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (prepared?.previewUrl) {
        URL.revokeObjectURL(prepared.previewUrl);
      }
    };
  }, [prepared]);

  async function handleSelectedFile(file: File | undefined | null) {
    if (!file) return;
    setError(null);
    setIsPreparing(true);

    try {
      const next = await prepareReceiptFile(file);
      setPrepared(next);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not process the selected file."
      );
    } finally {
      setIsPreparing(false);
    }
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    void handleSelectedFile(selected);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prepared) {
      setError("Please upload your bank transfer screenshot or PDF slip first.");
      return;
    }

    setError(null);
    setSubmittingPhase("ocr");

    try {
      const ocrResult = await verifyReceiptWithOcr(prepared.imageFile, payment);

      setSubmittingPhase("saving");
      const updated = await saveReceiptToMerchantApi(payment.id, {
        imageFile: prepared.imageFile,
        ocrResult,
        sourceFileName: prepared.sourceFileName,
        sourceFileType: prepared.sourceFileType,
        wasPdfConverted: prepared.wasPdfConverted,
      });

      onSubmitted(updated);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit payment slip. Please try again."
      );
    } finally {
      setSubmittingPhase("idle");
    }
  }

  const itemCount = payment.items.reduce((sum, item) => sum + item.quantity, 0);
  const isBusy = isPreparing || submittingPhase !== "idle";
  const progressMessage = isPreparing
    ? "Converting PDF receipt to flat image..."
    : submittingPhase === "ocr"
      ? "Analyzing receipt with OCR..."
      : submittingPhase === "saving"
        ? "Uploading receipt & saving payment..."
        : "";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
          Pay by bank transfer
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">Order #{payment.orderId}</p>
      </div>

      {payment.status === "REJECTED" && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Previous slip could not be verified</p>
            <p className="mt-0.5">
              Please upload a clear screenshot or PDF of your completed transfer
              receipt.
            </p>
          </div>
        </div>
      )}

      {/* Total Due & Expandable Items Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4">
          <p className="text-xs font-medium text-slate-500">Total Due</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(payment.currency, payment.amount)}
          </p>
        </div>

        <details className="order-items-details">
          <summary className="flex min-h-11 items-center justify-between px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer">
            <span>
              {itemCount > 0
                ? `${itemCount} ${itemCount === 1 ? "Item" : "Items"} in Order`
                : "Order Details"}
            </span>
            <ChevronDown
              className="details-chevron h-4 w-4 text-slate-500 shrink-0"
              aria-hidden="true"
            />
          </summary>

          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-700">
            {payment.items.length > 0 ? (
              <ul className="space-y-2">
                {payment.items.map((item, idx) => (
                  <li
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>
                      {item.name}{" "}
                      <span className="text-slate-500">× {item.quantity}</span>
                    </span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {payment.currency}{" "}
                      {(item.unitPrice * item.quantity).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">
                Bank transfer payment for Order #{payment.orderId}
              </p>
            )}
          </div>
        </details>
      </div>

      {/* Bank Details Card */}
      <section
        aria-labelledby="bank-details-heading"
        className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
      >
        <h2
          id="bank-details-heading"
          className="text-base font-semibold text-slate-900"
        >
          Bank Details
        </h2>

        <dl className="space-y-2.5">
          <div>
            <dt className="text-xs text-slate-500">Bank name</dt>
            <dd className="mt-0.5 text-sm font-bold text-slate-900">
              {payment.bankName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Account number</dt>
            <dd className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
              {payment.accountNumber}
            </dd>
          </div>
          {payment.accountHolder && (
            <div>
              <dt className="text-xs text-slate-500">Account name</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-800">
                {payment.accountHolder}
              </dd>
            </div>
          )}
        </dl>

        <CopyAccountButton accountNumber={payment.accountNumber} />
      </section>

      {/* Slip Upload Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isBusy) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (isBusy) return;
            const dropped = e.dataTransfer.files?.[0];
            void handleSelectedFile(dropped);
          }}
        >
          {!prepared ? (
            <label
              htmlFor={fileInputId}
              className={`dropzone-label flex min-h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                isDragging
                  ? "border-blue-500 bg-blue-50"
                  : "border-blue-300 bg-blue-50/40 hover:bg-blue-50/70"
              }`}
            >
              <input
                id={fileInputId}
                name="receiptFile"
                type="file"
                disabled={isBusy}
                accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleFileInputChange}
                className="visually-hidden"
              />
              <Upload
                className="h-6 w-6 text-blue-600"
                aria-hidden="true"
              />
              <span className="mt-2.5 text-sm font-semibold text-blue-600">
                Tap to Upload Transfer Screenshot
              </span>
              <span className="mt-1 text-xs text-slate-500">
                JPG, PNG or PDF · Up to 10 MB
              </span>
            </label>
          ) : (
            <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={prepared.previewUrl}
                  alt="Preview of selected payment slip"
                  className="h-16 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 truncate">
                    <FileCheck2
                      className="h-4 w-4 shrink-0 text-blue-600"
                      aria-hidden="true"
                    />
                    <span className="truncate">{prepared.sourceFileName}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {(prepared.imageFile.size / 1024).toFixed(0)} KB
                    {prepared.wasPdfConverted ? " · Converted from PDF" : ""}
                  </p>
                </div>
                <label
                  htmlFor={fileInputId}
                  className="dropzone-label inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    id={fileInputId}
                    name="receiptFile"
                    type="file"
                    disabled={isBusy}
                    accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                    onChange={handleFileInputChange}
                    className="visually-hidden"
                  />
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Change</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {isBusy && (
          <div className="space-y-1.5">
            <progress
              aria-label={progressMessage || "Processing receipt"}
              className="upload-progress"
              value={
                submittingPhase === "ocr"
                  ? 55
                  : submittingPhase === "saving"
                    ? 88
                    : undefined
              }
              max={100}
            />
            <output className="block text-center text-xs font-medium text-blue-700">
              {progressMessage}
            </output>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {submittingPhase === "ocr"
            ? "Verifying Slip..."
            : submittingPhase === "saving"
              ? "Submitting..."
              : "Submit Payment Slip"}
        </button>
      </form>
    </div>
  );
}
