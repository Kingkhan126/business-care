"use client";

import * as React from "react";
import { Printer, Pencil, Download, Copy, Check, X } from "lucide-react";
import { InvoiceDocument, InvoiceDocumentData } from "./InvoiceDocument";
import { saveInvoicePdf } from "@/lib/printing/save-invoice";
import { printInvoice } from "@/lib/printing/print-invoice";

interface InvoicePrintModalProps {
  invoice: InvoiceDocumentData | null;
  isOpen: boolean;
  onClose: () => void;
  canEdit: boolean;
  onEdit: () => void;
  action: "print" | "save" | "preview";
}

export function InvoicePrintModal({ invoice, isOpen, onClose, canEdit, onEdit, action }: InvoicePrintModalProps) {
  const modal=React.useRef<HTMLDialogElement>(null);
  React.useEffect(()=>{
    const dialog=modal.current;
    if(isOpen) dialog?.showModal();
    return ()=>dialog?.close();
  },[isOpen]);
  const [copied, setCopied] = React.useState(false);

  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const run = React.useCallback(async (mode: "print" | "save") => {
    if (!invoice) return;
    setBusy(true);
    setFailed(false);
    try {
      if (mode === "save") await saveInvoicePdf(invoice.invoiceNumber);
      else await printInvoice();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }, [invoice]);

  React.useEffect(() => {
    if (!isOpen) return;
    setFailed(false);
    if (action === "preview") return;
    const frame = requestAnimationFrame(() => run(action));
    return () => cancelAnimationFrame(frame);
  }, [action, isOpen, run]);

  if (!isOpen || !invoice) return null;



  const handleCopySummary = async () => {
    try {
      const lineDetails = (invoice.lines || [])
        .map(
          (l, i) =>
            `${i + 1}. ${l.description} x ${l.quantity} @ ${invoice.currency || "PKR"} ${Number(l.unitPrice).toFixed(2)} = ${invoice.currency || "PKR"} ${(
              Number(l.total ?? Number(l.quantity) * Number(l.unitPrice) - Number(l.discount || 0) + Number(l.taxAmount || 0))
            ).toFixed(2)}`
        )
        .join("\n");

      const text = `
*Adcare Meds & Pharmacy*
Invoice No: ${invoice.invoiceNumber}
Date: ${invoice.issueDate ? new Date(invoice.issueDate).toISOString().split("T")[0] : ""}
Status: ${invoice.status}

Bill To: ${invoice.customer?.displayName || "—"}
Contact: ${invoice.customer?.phone || "—"}

Items:
${lineDetails || "No line items recorded."}

Grand Total: ${invoice.currency || "PKR"} ${Number(invoice.total || 0).toFixed(2)}
Paid Amount: ${invoice.currency || "PKR"} ${Number(invoice.amountPaid || 0).toFixed(2)}
Current Due: ${invoice.currency || "PKR"} ${Number(invoice.balanceDue || 0).toFixed(2)}

Thank you for choosing Adcare Meds & Pharmacy!
      `.trim();

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (e) {
      console.error("Failed to copy summary", e);
    }
  };

  return (
    <dialog ref={modal} onCancel={onClose} aria-label="Invoice preview" className="m-auto w-[min(96vw,900px)] p-0 print:max-w-none">
      <div className="relative flex flex-col w-full max-w-4xl max-h-[96vh] rounded-2xl glass-panel shadow-2xl border border-indigo-500/20 overflow-hidden print:border-none print:shadow-none print:max-h-none print:rounded-none">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3.5 border-b border-white/10 bg-slate-900/90 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <Printer className="h-5 w-5 text-indigo-400" />
            <h2 className="text-sm sm:text-base font-bold text-white">Tax Invoice Preview</h2>
            <span className="text-xs font-mono text-indigo-300 ml-1 px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">
              {invoice.invoiceNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 sm:gap-3">
            {canEdit&&<button
              onClick={onEdit} disabled={busy}
              title={["VOID", "CANCELLED"].includes(invoice.status) ? "Create an editable replacement draft" : "Edit invoice"}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-indigo-200 bg-indigo-500/20 disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" /> {["VOID", "CANCELLED"].includes(invoice.status) ? "Edit as Copy" : "Edit"}
            </button>}
            <button
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
              title="Copy text summary"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? "Copied!" : "Copy Summary"}</span>
            </button>

            <button
              disabled={busy} onClick={() => run("save")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
              title="Download receipt as PDF"
            >
              <Download className="h-3.5 w-3.5 text-indigo-400" />
              <span>Save PDF</span>
            </button>

            <button
              disabled={busy} onClick={() => run("print")}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/30 transition-all"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>

            <button
              disabled={busy} onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors ml-1"
              title="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {failed && <p role="alert" className="p-2 text-sm text-rose-200 print:hidden">Could not prepare this receipt. Please try again.</p>}
        <div className="flex-1 overflow-auto p-2 sm:p-3 bg-slate-950/70 print:p-0 print:bg-white print:overflow-visible">
          <InvoiceDocument invoice={invoice} />
        </div>

        <div className="py-2 text-center text-xs text-slate-400 bg-slate-900 print:hidden shrink-0">
          80 mm receipt · Additional products continue on the next printed page
        </div>
      </div>
    </dialog>
  );
}

// Re-export type for backwards compatibility
export type { InvoiceDocumentData as InvoicePrintData };
