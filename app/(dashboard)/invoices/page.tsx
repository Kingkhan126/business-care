"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { InvoiceRegister } from "@/components/invoices/InvoiceRegister";
import { Permissions } from "@/components/layout/AppShell";
import { CalculationEngine } from "@/server/services/CalculationEngine";
import {
  InvoicePrintModal,
  InvoicePrintData,
} from "@/components/invoices/InvoicePrintModal";
import { useWorkspaceCurrency } from "@/components/layout/WorkspaceCurrency";
import { useRouter } from "next/navigation";
import { refreshDashboardAfterSave } from "@/app/actions/refresh-dashboard";

interface Customer {
  id: string;
  customerNumber: string;
  displayName: string;
  legalName?: string | null;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  billingAddressLine1?: string | null;
  billingCity?: string | null;
  billingCountry?: string | null;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  sellingPrice: number;
}

interface InvoiceLine {
  productId?: string | null;
  serviceId?: string | null;
  unitOfMeasure?: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  discount: number;
  product?: { name: string; sku: string } | null;
  total?: number | string;
}

export interface SalesInvoice {
  terms?: string | null;
  warehouseId?: string | null;
  currency: string;
  id: string;
  invoiceNumber: string;
  updatedAt: string;
  customerId: string;
  issueDate: string;
  dueDate: string;
  status: string;
  total: number;
  amountPaid: number;
  balanceDue: number;
  customer: Customer;
  notes?: string | null;
  lines?: InvoiceLine[];
  _count?: { lines: number };
}

export default function InvoicesPage() {
  const router = useRouter();
  const currency = useWorkspaceCurrency();
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const permissions = React.useContext(Permissions);
  const [duplicate, setDuplicate] = useState(false);
  const [terms, setTerms] = useState("");
  const [revision, setRevision] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const editor = React.useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (showCreateModal) editor.current?.showModal();
  }, [showCreateModal]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<SalesInvoice | null>(null);
  const [notice, setNotice] = useState("");
  const [paying, setPaying] = useState<SalesInvoice | null>(null);
  const paymentDialog = React.useRef<HTMLDialogElement>(null);
  const [paymentError, setPaymentError] = useState("");
  const [printInvoice, setPrintInvoice] = useState<InvoicePrintData | null>(
    null,
  );
  const [action, setAction] = useState<"print" | "save" | "preview">("preview");
  const [previewItem, setPreviewItem] = useState<SalesInvoice | null>(null);
  const [opening, setOpening] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  );
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<InvoiceLine[]>([
    { description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 },
  ]);

  const totals = React.useMemo(
    () => CalculationEngine.calculateDocument(lines),
    [lines],
  );
  const requestId = React.useRef(0);
  const fetchData = React.useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError("");
    try {
      const records: SalesInvoice[] = [];
      do {
        const response = await fetch(
          "/api/invoices?take=200&skip=" + records.length,
        );
        if (!response.ok) throw new Error();
        const batch = await response.json();
        if (id !== requestId.current) return;
        records.push(...batch.items);
        if (records.length >= batch.total || !batch.items.length) break;
      } while (true);
      setInvoices(Array.from(new Map(records.map((r) => [r.id, r])).values()));
    } catch {
      if (id === requestId.current) setLoadError("Could not load invoices.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    fetchData();
    if (
      new URLSearchParams(window.location.search).get("create") === "1" &&
      permissions.includes("invoices.create")
    ) {
      setShowCreateModal(true);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    }
  }, [fetchData, permissions]);
  useEffect(() => {
    if (!showCreateModal) return;
    let cancelled = false;
    async function choices<T>(path: string, save: (items: T[]) => void) {
      try {
        const res = await fetch("/api/" + path + "?take=200");
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) save(data.items);
      } catch {
        if (!cancelled)
          setError("Could not load " + path + ". Reopen this form to retry.");
      }
    }
    if (permissions.includes("customers.read"))
      choices("customers", setCustomers);
    if (permissions.includes("products.read")) choices("products", setProducts);
    return () => {
      cancelled = true;
    };
  }, [showCreateModal, permissions]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleAddLine = () => {
    setLines([
      ...lines,
      { description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 },
    ]);
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    const updated = [...lines];
    updated[index] = {
      ...updated[index],
      productId: productId || undefined,
      serviceId: undefined,
      unitOfMeasure: undefined,
      description: prod
        ? `${prod.name} (${prod.sku})`
        : updated[index].description,
      unitPrice: prod ? Number(prod.sellingPrice) : updated[index].unitPrice,
    };
    setLines(updated);
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const preview =
      (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "preview";
    setSubmitting(true);

    try {
      const updating = editing && !copying;
      const res = await fetch(
        updating ? `/api/invoices/${editing.id}` : "/api/invoices",
        {
          method: updating ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            notesOnly && editing
              ? { updatedAt: editing.updatedAt, notes: notes || null }
              : {
                  customerId: selectedCustomer,
                  ...(updating
                    ? { updatedAt: editing.updatedAt }
                    : { currency, terms, warehouseId: editing?.warehouseId }),
                  issueDate:
                    editing?.issueDate.slice(0, 10) === issueDate
                      ? editing.issueDate
                      : issueDate,
                  dueDate:
                    editing?.dueDate.slice(0, 10) === dueDate
                      ? editing.dueDate
                      : dueDate,
                  notes: notes || null,
                  lines,
                },
          ),
        },
      );

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(
          errData.details?.[0]?.message ||
            errData.error ||
            "Failed to save invoice",
        );
      }

      const createdInvoice = await res.json();
      await refreshDashboardAfterSave().catch(() => router.refresh());

      setShowCreateModal(false);
      setSelectedCustomer("");
      setNotes("");
      setLines([
        { description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 },
      ]);
      if (!editing || copying) setRevision((n) => n + 1);
      fetchData();

      if (editing) {
        setNotice(
          copying
            ? `${createdInvoice.invoiceNumber} saved as a draft from ${editing.invoiceNumber}. Review it, then click Issue to make it payable.`
            : editing.invoiceNumber + " updated.",
        );
        setEditing(null);
        return;
      }
      if (!preview) {
        setNotice(createdInvoice.invoiceNumber + " saved.");
        return;
      }
      setAction("preview");
      // Load the same branding, cashier and payment data as the saved-invoice preview.
      const detailResponse = await fetch(
        `/api/invoices/${createdInvoice.id}`,
      ).catch(() => null);
      const detail = detailResponse?.ok
        ? await detailResponse.json()
        : createdInvoice;
      setPreviewItem(detail);
      setPrintInvoice(detail);
      setIsPrintModalOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPrint = async (
    inv: SalesInvoice,
    mode: "preview" | "save" | "print",
  ) => {
    if (opening) return;
    setOpening(true);
    setNotice("");
    try {
      const res = await fetch(`/api/invoices/${inv.id}`);
      if (!res.ok) throw new Error();
      const detail = await res.json();
      setAction(mode);
      setPreviewItem(detail);
      setPrintInvoice(detail);
      setIsPrintModalOpen(true);
    } catch {
      setNotice("Could not load the invoice. Please try again.");
    } finally {
      setOpening(false);
    }
  };

  const copying =
    editing &&
    (duplicate || editing.status === "VOID" || editing.status === "CANCELLED");
  const notesOnly = editing?.status === "PAID" && !copying;
  const formCurrency = editing && !copying ? editing.currency : currency;

  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paying || submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setPaymentError("");
    try {
      const response = await fetch("/api/customer-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: paying.customerId,
          currency: paying.currency,
          applyTo: { invoiceId: paying.id, updatedAt: paying.updatedAt },
          amount: Number(form.get("amount")),
          paymentDate: form.get("date"),
          paymentMethod: form.get("method"),
          reference: form.get("reference") || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setPaymentError(result.error || "Could not record payment.");
        return;
      }
      paymentDialog.current?.close();
      setPaying(null);
      setNotice(
        `Payment ${result.paymentNumber} recorded for ${paying.invoiceNumber}.`,
      );
      await fetchData();
      await refreshDashboardAfterSave().catch(() => router.refresh());
    } catch {
      setPaymentError(
        "Could not confirm payment. Refresh and check the balance before trying again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function changeStatus(id: string, action: "issue" | "void") {
    if (opening) return;
    setOpening(true);
    try {
      const response = await fetch("/api/invoices/" + id + "/" + action, {
        method: "POST",
      });
      if (!response.ok) {
        setNotice((await response.json()).error || "Invoice update failed.");
        return;
      }
      setNotice(action === "issue" ? "Invoice issued." : "Invoice voided.");
      await fetchData();
      await refreshDashboardAfterSave().catch(() => router.refresh());
    } catch {
      setNotice("Could not confirm the update. Refresh before retrying.");
    } finally {
      setOpening(false);
    }
  }

  function openForm(inv: SalesInvoice | null, asCopy = false) {
    setDuplicate(asCopy);
    setTerms(inv?.terms ?? "");
    setError(null);
    setNotice("");
    setEditing(inv);
    setSelectedCustomer(inv?.customerId ?? "");
    setIssueDate((inv?.issueDate ?? new Date().toISOString()).slice(0, 10));
    setDueDate(
      (
        inv?.dueDate ?? new Date(Date.now() + 30 * 86400000).toISOString()
      ).slice(0, 10),
    );
    setNotes(inv?.notes ?? "");
    setLines(
      inv?.lines?.map((line) => ({
        productId: line.productId,
        serviceId: line.serviceId,
        unitOfMeasure: line.unitOfMeasure,
        description: line.description,
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
        discount: Number(line.discount ?? 0),
        taxRate: Number(line.taxRate ?? 0),
        product: line.product,
      })) ?? [
        { description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 },
      ],
    );
    setShowCreateModal(true);
  }

  return (
    <div className="space-y-6">
      {notice && (
        <button
          role="status"
          onClick={() => setNotice("")}
          className="fixed right-4 bottom-5 max-w-[90vw] z-50 popover p-4 text-left"
        >
          {notice}
        </button>
      )}
      <InvoiceRegister
        key={revision}
        rows={invoices}
        currency={currency}
        loading={loading}
        busy={opening}
        retry={fetchData}
        error={loadError}
        open={handleOpenPrint}
        edit={openForm}
        pay={(inv) => {
          setNotice("");
          setPaymentError("");
          setPaying(inv);
          paymentDialog.current?.showModal();
        }}
        issue={(id) => changeStatus(id, "issue")}
        voidInvoice={(id) => changeStatus(id, "void")}
      />

      {/* Create Invoice Modal — glass backdrop + glass panel */}
      {showCreateModal && (
        <dialog
          ref={editor}
          aria-labelledby="invoice-editor-title"
          onCancel={(event) => {
            if (submitting) event.preventDefault();
            else setShowCreateModal(false);
          }}
          className="invoice-editor m-auto w-[min(94vw,820px)] rounded-2xl bg-slate-900 text-slate-200 shadow-glass-lg p-6 max-h-[90vh] overflow-y-auto border border-indigo-500/20 backdrop:bg-black/70"
        >
          <h2
            id="invoice-editor-title"
            className="text-lg font-bold text-white mb-4 text-depth"
          >
            {copying
              ? "Edit a copy of " + editing.invoiceNumber
              : editing
                ? "Edit " + editing.invoiceNumber
                : "Create Sales Invoice"}
          </h2>

          <form onSubmit={handleSaveInvoice} className="space-y-4">
            {copying && (
              <div className="space-y-2 rounded-lg bg-indigo-500/10 p-3 text-sm text-slate-200">
                <p>
                  The original stays {editing.status.toLowerCase()}. Saving
                  creates a new draft with a new number. Check the dates and
                  prices before issuing it. Payments are not copied.
                </p>
                {editing.currency !== currency && (
                  <label className="flex items-start gap-2 text-amber-200">
                    <input required type="checkbox" className="mt-1" />I checked
                    the prices and discounts in {currency}. The original was in{" "}
                    {editing.currency}. No exchange rate was applied.
                  </label>
                )}
              </div>
            )}
            {notesOnly && (
              <p>
                This invoice is paid in full. You can edit receipt notes.
                Amounts, items and payments are locked.
              </p>
            )}
            {!notesOnly && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="inv-field-0"
                      className="block text-xs font-medium text-slate-400"
                    >
                      Customer *
                    </label>
                    <select
                      id="inv-field-0"
                      required
                      disabled={!copying && Number(editing?.amountPaid) > 0}
                      value={selectedCustomer}
                      onChange={(e) => setSelectedCustomer(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/10 glass-input p-2 text-sm text-slate-200"
                    >
                      <option value="">Select Customer...</option>
                      {editing &&
                        !customers.some((c) => c.id === editing.customerId) && (
                          <option value={editing.customerId}>
                            {editing.customer.displayName}
                          </option>
                        )}
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.displayName} ({c.customerNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="inv-field-1"
                      className="block text-xs font-medium text-slate-400"
                    >
                      Issue Date *
                    </label>
                    <input
                      id="inv-field-1"
                      type="date"
                      required
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/10 glass-input p-2 text-sm text-slate-200"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-field-2"
                      className="block text-xs font-medium text-slate-400"
                    >
                      Due Date *
                    </label>
                    <input
                      id="inv-field-2"
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/10 glass-input p-2 text-sm text-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                    Line Items
                  </label>
                  <div className="space-y-3">
                    {lines.map((line, idx) => (
                      <div key={idx} className="line-inputs">
                        <label>
                          Product
                          <select
                            value={line.productId ?? ""}
                            onChange={(e) =>
                              handleProductSelect(idx, e.target.value)
                            }
                            className="w-1/3 rounded-lg border border-white/10 glass-input p-1.5 text-xs text-slate-200"
                          >
                            <option value="">Select Item (Optional)...</option>
                            {line.productId &&
                              !products.some(
                                (p) => p.id === line.productId,
                              ) && (
                                <option value={line.productId}>
                                  {line.product?.name || line.description}
                                </option>
                              )}
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} - {currency}{" "}
                                {Number(p.sellingPrice).toFixed(2)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Description *
                          <input
                            type="text"
                            placeholder="Description *"
                            required
                            value={line.description}
                            onChange={(e) => {
                              const updated = [...lines];
                              updated[idx].description = e.target.value;
                              setLines(updated);
                            }}
                            className="flex-1 rounded-lg border border-white/10 glass-input p-1.5 text-xs text-slate-200 placeholder:text-slate-500"
                          />
                        </label>
                        <label>
                          Quantity
                          <input
                            type="number"
                            placeholder="Qty"
                            required
                            min="0.0001"
                            step="0.0001"
                            value={line.quantity}
                            onChange={(e) => {
                              const updated = [...lines];
                              updated[idx].quantity = Number(e.target.value);
                              setLines(updated);
                            }}
                            className="w-16 rounded-lg border border-white/10 glass-input p-1.5 text-xs text-slate-200"
                          />
                        </label>
                        <label>
                          Rate ({formCurrency})
                          <input
                            type="number"
                            placeholder={"Price (" + formCurrency + ")"}
                            required
                            min="0"
                            step="0.01"
                            value={line.unitPrice}
                            onChange={(e) => {
                              const updated = [...lines];
                              updated[idx].unitPrice = Number(e.target.value);
                              setLines(updated);
                            }}
                            className="w-28 rounded-lg border border-white/10 glass-input p-1.5 text-xs text-slate-200"
                          />
                        </label>
                        {lines.length > 1 && (
                          <button
                            type="button"
                            className="text-xs text-rose-300"
                            onClick={() =>
                              setLines(lines.filter((_, i) => i !== idx))
                            }
                          >
                            Remove
                          </button>
                        )}
                        <div className="contents">
                          <label>
                            Discount ({formCurrency}){" "}
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              className="glass-input w-24 rounded p-1"
                              value={line.discount}
                              onChange={(e) =>
                                setLines(
                                  lines.map((l, i) =>
                                    i === idx
                                      ? {
                                          ...l,
                                          discount: Number(e.target.value),
                                        }
                                      : l,
                                  ),
                                )
                              }
                            />
                          </label>
                          <label>
                            Tax (%){" "}
                            <input
                              type="number"
                              min="0"
                              step="any"
                              required
                              className="glass-input w-20 rounded p-1"
                              value={line.taxRate}
                              onChange={(e) =>
                                setLines(
                                  lines.map((l, i) =>
                                    i === idx
                                      ? {
                                          ...l,
                                          taxRate: Number(e.target.value),
                                        }
                                      : l,
                                  ),
                                )
                              }
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="mt-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    + Add Line Item
                  </button>
                </div>
              </>
            )}
            <label className="block text-xs text-slate-300">
              Notes
              <textarea
                className="mt-1 w-full rounded-lg glass-input p-2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            {(!editing || copying) && (
              <label className="block text-xs text-slate-300">
                Payment terms
                <input
                  className="block mt-1 w-full px-3"
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                />
              </label>
            )}
            {!notesOnly && (
              <dl className="glass-surface rounded-lg p-4 space-y-1 text-sm">
                {Object.entries({
                  Subtotal: totals.subtotal,
                  Discount: -totals.discountTotal,
                  Tax: totals.taxTotal,
                  "Grand total": totals.total,
                }).map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between last:border-t last:border-white/10 last:pt-2 last:font-semibold"
                  >
                    <dt>{label}</dt>
                    <dd>
                      {formCurrency} {value.toFixed(2)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-300"
              >
                {error}
              </div>
            )}
            <div className="sticky -bottom-6 bg-[var(--modal)] flex flex-wrap justify-end gap-3 py-4 border-t border-white/5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-white/10 glass-surface px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-700 px-4 py-2 text-sm font-semibold text-white bevel-raised hover:from-indigo-400 hover:to-indigo-600 hover:shadow-glow-indigo disabled:opacity-50 transition-all duration-150"
              >
                {submitting
                  ? "Saving..."
                  : copying
                    ? "Save New Draft"
                    : editing
                      ? "Save Changes"
                      : "Save Invoice"}
              </button>
              {!editing && (
                <button
                  type="submit"
                  value="preview"
                  disabled={submitting}
                  className="rounded-lg border border-indigo-400/40 px-4 py-2 text-sm font-semibold text-indigo-200"
                >
                  Save &amp; Preview
                </button>
              )}
            </div>
          </form>
        </dialog>
      )}

      {/* Invoice Print & Save Modal */}
      <dialog
        ref={paymentDialog}
        aria-labelledby="payment-title"
        onCancel={(e) => {
          if (submitting) e.preventDefault();
        }}
        onClose={() => setPaying(null)}
        className="m-auto w-[min(92vw,420px)] rounded-2xl border border-white/10 bg-slate-900 p-6 text-white shadow-xl backdrop:bg-black/70"
      >
        {paying && (
          <form onSubmit={recordPayment} className="space-y-4 text-sm">
            <h2 id="payment-title" className="text-lg font-bold">
              Record Payment · {paying.invoiceNumber}
            </h2>
            <p>
              {paying.customer.displayName} · Balance due{" "}
              <strong>
                {paying.currency} {Number(paying.balanceDue).toFixed(2)}
              </strong>
            </p>
            <label className="block">
              Amount received ({paying.currency})
              <input
                autoFocus
                name="amount"
                type="number"
                required
                min="0.01"
                step="0.01"
                max={Number(paying.balanceDue)}
                defaultValue={Number(paying.balanceDue).toFixed(2)}
                className="mt-1 w-full rounded-lg glass-input p-2"
              />
            </label>
            <p className="text-xs text-slate-300">
              Enter a smaller amount for a partial payment. Only record money
              you have received.
            </p>
            <label className="block">
              Payment method
              <select
                required
                name="method"
                defaultValue=""
                className="mt-1 w-full rounded-lg bg-slate-800 p-2"
              >
                <option value="" disabled>
                  Select method
                </option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank transfer</option>
                <option value="CARD">Card</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="block">
              Payment date
              <input
                type="date"
                required
                name="date"
                defaultValue={new Date(
                  Date.now() - new Date().getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 10)}
                className="mt-1 w-full rounded-lg glass-input p-2"
              />
            </label>
            <label className="block">
              Reference (optional)
              <input
                name="reference"
                className="mt-1 w-full rounded-lg glass-input p-2"
              />
            </label>
            {paymentError && (
              <p role="alert" className="text-rose-300">
                {paymentError}
              </p>
            )}
            <div className="flex justify-end gap-4">
              <button
                type="button"
                disabled={submitting}
                onClick={() => paymentDialog.current?.close()}
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold hover:bg-emerald-600"
              >
                {submitting ? "Saving..." : "Confirm Payment"}
              </button>
            </div>
          </form>
        )}
      </dialog>
      <InvoicePrintModal
        invoice={printInvoice}
        action={action}
        canEdit={permissions.includes(
          ["VOID", "CANCELLED"].includes(previewItem?.status ?? "")
            ? "invoices.create"
            : "invoices.update",
        )}
        onEdit={() => {
          if (!previewItem) return;
          setIsPrintModalOpen(false);
          openForm(previewItem);
        }}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />
    </div>
  );
}
