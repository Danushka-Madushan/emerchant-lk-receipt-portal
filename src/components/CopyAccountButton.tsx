import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy } from "lucide-react";

interface CopyAccountButtonProps {
  accountNumber: string;
}

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = Object.assign(document.createElement("textarea"), {
    value: text,
  });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function CopyAccountButton({ accountNumber }: CopyAccountButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnnouncementRef = useRef("");

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    const clean = accountNumber.trim();
    if (!clean) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    let ok = false;
    try {
      await navigator.clipboard.writeText(clean);
      ok = true;
    } catch {
      ok = legacyCopy(clean);
    }

    const baseMsg = ok ? "Copied" : "Copy failed";
    const nextMsg =
      lastAnnouncementRef.current === baseMsg ? `${baseMsg}\u00A0` : baseMsg;
    lastAnnouncementRef.current = nextMsg;

    setStatus(ok ? "copied" : "failed");
    setAnnouncement("");
    requestAnimationFrame(() => {
      setAnnouncement(nextMsg);
    });

    timerRef.current = setTimeout(() => {
      setStatus("idle");
      setAnnouncement("");
    }, 2000);
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleCopy}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
          status === "copied"
            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
            : status === "failed"
              ? "border-rose-300 bg-rose-50 text-rose-700"
              : "border-slate-200 bg-white text-blue-600 hover:bg-blue-50/50"
        }`}
      >
        {status === "copied" ? (
          <>
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : status === "failed" ? (
          <>
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Copy failed</span>
          </>
        ) : (
          <>
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Copy Account No</span>
          </>
        )}
      </button>
      <output className="visually-hidden">{announcement}</output>
    </div>
  );
}
