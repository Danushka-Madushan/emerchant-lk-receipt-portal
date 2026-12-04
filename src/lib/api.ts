export type PaymentStatus = "PENDING" | "PROCESSING" | "VERIFIED" | "REJECTED";

export interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface ReceiptSubmission {
  id: string;
  paymentId: string;
  ocrReceiptId: string | null;
  imageUrl: string;
  imageDisplayUrl: string | null;
  sourceFileName: string | null;
  sourceFileType: string | null;
  wasPdfConverted: boolean;
  riskScore: number | null;
  riskLevel: string | null;
  recommendation: string | null;
  detectedBank: string | null;
  extractedAmount: string | null;
  extractedReference: string | null;
  verdict: string;
  createdAt: string;
}

export interface PaymentDetails {
  id: string;
  orderId: string;
  merchantName: string;
  amount: string;
  currency: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string | null;
  buyerPhone: string | null;
  items: OrderItem[];
  stockHoldMinutes: number;
  stockHoldExpiresAt: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  status: PaymentStatus;
  paymentLink: string;
  createdAt: string;
  updatedAt: string;
  latestReceipt: ReceiptSubmission | null;
}

export interface OcrVerifyResponse {
  receipt_id: string;
  registered: boolean;
  risk: {
    score: number;
    level: string;
    recommendation: string;
  };
  signals: Array<{
    code: string;
    weight: number;
    detail: string;
  }>;
  bank: {
    name: string;
    confidence: number;
  };
  fields: Record<string, unknown>;
  buyer_trust?: Record<string, unknown> | null;
  processing_ms?: number;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const OCR_API_URL = (
  import.meta.env.VITE_OCR_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export async function getPaymentDetails(
  paymentId: string
): Promise<PaymentDetails> {
  const res = await fetch(
    `${API_BASE_URL}/api/payments/${encodeURIComponent(paymentId)}`,
    {
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    payment?: PaymentDetails;
    error?: string;
  };
  if (!res.ok || !data.payment) {
    throw new Error(
      data.error ?? `Unable to load payment details (HTTP ${res.status}).`
    );
  }
  return data.payment;
}

export async function verifyReceiptWithOcr(
  imageFile: File,
  payment: PaymentDetails
): Promise<OcrVerifyResponse> {
  const formData = new FormData();
  formData.append("file", imageFile, imageFile.name);
  formData.append("order_id", payment.orderId);
  formData.append("expected_amount", payment.amount);
  formData.append("expected_account", payment.accountNumber.replace(/\s+/g, ""));
  if (payment.buyerPhone) {
    formData.append("buyer_phone", payment.buyerPhone);
  }
  formData.append("register", "true");
  formData.append("include_raw_text", "false");

  const res = await fetch(`${OCR_API_URL}/verify-receipt`, {
    method: "POST",
    headers: { Accept: "application/json" },
    body: formData,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<OcrVerifyResponse> & {
    detail?: unknown;
  };

  if (!res.ok || !data.receipt_id) {
    let detail = `OCR API failed with HTTP ${res.status}.`;
    if (typeof data.detail === "string" && data.detail.trim()) {
      detail = data.detail;
    } else if (Array.isArray(data.detail)) {
      const messages = data.detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : ""
        )
        .filter(Boolean);
      if (messages.length > 0) {
        detail = messages.join("; ");
      }
    }
    throw new Error(detail);
  }

  return data as OcrVerifyResponse;
}

export async function saveReceiptToMerchantApi(
  paymentId: string,
  payload: {
    imageFile: File;
    ocrResult: OcrVerifyResponse;
    sourceFileName: string;
    sourceFileType: string;
    wasPdfConverted: boolean;
  }
): Promise<PaymentDetails> {
  const formData = new FormData();
  formData.append("image", payload.imageFile, payload.imageFile.name);
  formData.append("ocrResult", JSON.stringify(payload.ocrResult));
  formData.append("sourceFileName", payload.sourceFileName);
  formData.append("sourceFileType", payload.sourceFileType);
  formData.append("wasPdfConverted", String(payload.wasPdfConverted));

  const res = await fetch(
    `${API_BASE_URL}/api/payments/${encodeURIComponent(paymentId)}/receipt`,
    {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    payment?: PaymentDetails;
    error?: string;
  };

  if (!res.ok || !data.payment) {
    throw new Error(
      data.error ?? `Failed to save receipt (HTTP ${res.status}).`
    );
  }

  return data.payment;
}
