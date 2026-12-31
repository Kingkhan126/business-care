"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { Plus, Search, Download, Pencil, Printer } from "lucide-react";
import { InvoicePrintModal, InvoicePrintData } from "@/components/invoices/InvoicePrintModal";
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

interface SalesInvoice {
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

/* ── 3D Floating Ledger Icon ── */
function FloatingLedgerIcon() {
  return (
    <div className="animate-float-3d animate-glow-pulse">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_8px_24px_rgba(99,102,241,0.3)]"
      >
        {/* Book body */}
        <rect x="16" y="12" width="56" height="72" rx="4" fill="url(#ledger-gradient)" stroke="rgba(99,102,241,0.4)" strokeWidth="1.5" />
        {/* Spine highlight */}
        <rect x="16" y="12" width="8" height="72" rx="4" fill="rgba(99,102,241,0.25)" />
        {/* Pages */}
        <rect x="28" y="24" width="36" height="2" rx="1" fill="rgba(148,163,184,0.3)" />
        <rect x="28" y="32" width="36" height="2" rx="1" fill="rgba(148,163,184,0.3)" />
        <rect x="28" y="40" width="28" height="2" rx="1" fill="rgba(148,163,184,0.3)" />
        <rect x="28" y="48" width="36" height="2" rx="1" fill="rgba(148,163,184,0.3)" />
        <rect x="28" y="56" width="20" height="2" rx="1" fill="rgba(148,163,184,0.3)" />
        <rect x="28" y="64" width="36" height="2" rx="1" fill="rgba(148,163,184,0.3)" />
        {/* Rupee sign circle */}
        <circle cx="68" cy="68" r="16" fill="rgba(99,102,241,0.9)" stroke="rgba(129,140,248,0.6)" strokeWidth="1.5" />
        <text x="68" y="74" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold" fontFamily="Inter, sans-serif">₨</text>
        {/* Top-right bookmark */}
        <path d="M60 12 L60 26 L66 20 L72 26 L72 12" fill="rgba(99,102,241,0.5)" />
        <defs>
          <linearGradient id="ledger-gradient" x1="16" y1="12" x2="72" y2="84" gradientUnits="userSpaceOnUse">
            <stop stopColor="rgba(30,41,59,0.95)" />
            <stop offset="1" stopColor="rgba(15,23,42,0.95)" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export default function InvoicesPage() {
  const router = useRouter();
  const currency = useWorkspaceCurrency();
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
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
  const [printInvoice, setPrintInvoice] = useState<InvoicePrintData | null>(null);
  const [action, setAction] = useState<"print" | "save" | "preview">("preview");
  const [previewItem, setPreviewItem] = useState<SalesInvoice | null>(null);
  const [opening, setOpening] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<InvoiceLine[]>([
    { description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 },
  ]);

  const fetchData = React.useCallback(async () => {
    try {
      setLoading(true);
      const [invRes, custRes, prodRes] = await Promise.all([
        fetch(`/api/invoices?search=${encodeURIComponent(search)}`),
        fetch("/api/customers?take=100"),
        fetch("/api/products?take=100"),
      ]);

      if (invRes.ok) {
        const data = await invRes.json();
        setInvoices(data.items || []);
      }
      if (custRes.ok) {
        const data = await custRes.json();
        setCustomers(data.items || []);
      }
      if (prodRes.ok) {
        const data = await prodRes.json();
        setProducts(data.items || []);
      }
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddLine = () => {
    setLines([...lines, { description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 }]);
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    const updated = [...lines];
    updated[index] = {
      ...updated[index],
      productId: productId || undefined,
      serviceId: undefined,
      unitOfMeasure: undefined,
      description: prod ? `${prod.name} (${prod.sku})` : updated[index].description,
      unitPrice: prod ? Number(prod.sellingPrice) : updated[index].unitPrice,
    };
    setLines(updated);
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const preview = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "preview";
    setSubmitting(true);

    try {
      const res = await fetch(editing ? `/api/invoices/${editing.id}` : "/api/invoices", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing?.status === "PAID" ? { updatedAt: editing.updatedAt, notes: notes || null } : {
          customerId: selectedCustomer,
          ...(editing ? { updatedAt: editing.updatedAt } : { currency }),
          issueDate: editing?.issueDate.slice(0, 10) === issueDate ? editing.issueDate : issueDate,
          dueDate: editing?.dueDate.slice(0, 10) === dueDate ? editing.dueDate : dueDate,
          notes: notes || null,
          lines,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.details?.[0]?.message || errData.error || "Failed to save invoice");
      }

      const createdInvoice = await res.json();
      await refreshDashboardAfterSave().catch(() => router.refresh());

      setShowCreateModal(false);
      setSelectedCustomer("");
      setNotes("");
      setLines([{ description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 }]);
      fetchData();

      if (editing) {
        setNotice(editing.invoiceNumber + " updated.");
        setEditing(null);
        return;
      }
      if (!preview) {
        setNotice(createdInvoice.invoiceNumber + " saved.");
        return;
      }
      setAction("preview");
      // Load the same branding, cashier and payment data as the saved-invoice preview.
      const detailResponse = await fetch(`/api/invoices/${createdInvoice.id}`).catch(() => null);
      const detail = detailResponse?.ok ? await detailResponse.json() : createdInvoice;
      setPreviewItem(detail);
      setPrintInvoice(detail);
      setIsPrintModalOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPrint = async (inv: SalesInvoice, mode: "preview" | "save" | "print") => {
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

  const notesOnly = editing?.status === "PAID";
  const locked = editing?.status === "VOID" || editing?.status === "CANCELLED";

  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paying || submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setPaymentError("");
    try {
      const response = await fetch("/api/customer-payments", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: paying.customerId, currency: paying.currency,
          applyTo: { invoiceId: paying.id, updatedAt: paying.updatedAt },
          amount: Number(form.get("amount")), paymentDate: form.get("date"),
          paymentMethod: form.get("method"), reference: form.get("reference") || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setPaymentError(result.error || "Could not record payment.");
        return;
      }
      paymentDialog.current?.close();
      setPaying(null);
      setNotice(`Payment ${result.paymentNumber} recorded for ${paying.invoiceNumber}.`);
      await fetchData();
      await refreshDashboardAfterSave().catch(() => router.refresh());
    } catch {
      setPaymentError("Could not confirm payment. Refresh and check the balance before trying again.");
    } finally {
      setSubmitting(false);
    }
  }

  const handleIssueInvoice = async (id: string) => {
    try {
      const res = await fetch(`/api/invoices/${id}/issue`, { method: "POST" });
      if (res.ok) {
        alert("Invoice issued successfully! Stock deducted for inventoried products.");
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to issue invoice");
      }
    } catch (err) {
      console.error("Issue failed:", err);
    }
  };

  function openForm(inv: SalesInvoice | null) {
    setError(null);
    setNotice("");
    setEditing(inv);
    setSelectedCustomer(inv?.customerId ?? "");
    setIssueDate((inv?.issueDate ?? new Date().toISOString()).slice(0, 10));
    setDueDate((inv?.dueDate ?? new Date(Date.now() + 30 * 86400000).toISOString()).slice(0, 10));
    setNotes(inv?.notes ?? "");
    setLines(inv?.lines?.map(line => ({
      productId: line.productId, serviceId: line.serviceId, unitOfMeasure: line.unitOfMeasure,
      description: line.description, quantity: Number(line.quantity), unitPrice: Number(line.unitPrice),
      discount: Number(line.discount ?? 0), taxRate: Number(line.taxRate ?? 0), product: line.product,
    })) ?? [{ description: "", quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 }]);
    setShowCreateModal(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white text-depth">Sales Invoices</h1>
          <p className="text-sm text-slate-400">Manage invoices, issue documents, and track customer payments.</p>
        </div>
        <button
          onClick={() => openForm(null)}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-700 px-4 py-2 text-sm font-semibold text-white bevel-raised hover:from-indigo-400 hover:to-indigo-600 hover:shadow-glow-indigo transition-all duration-150"
        >
          <Plus className="h-4 w-4" />
          Create Invoice
        </button>
      </div>

      {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
      {/* Search bar — glass panel with recessed input */}
      <div className="flex items-center gap-3 rounded-xl glass-panel p-3 shadow-glass-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by invoice number or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-white/5 glass-input pl-9 pr-4 py-2 text-sm text-slate-300 placeholder:text-slate-500 focus:border-indigo-500/40 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all"
          />
        </div>
      </div>

      {/* Data table — glass panel */}
      <div className="overflow-x-auto rounded-xl glass-panel shadow-glass-md">
        <table className="w-full text-left text-sm text-slate-400">
          <thead className="border-b border-white/5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-3">Invoice #</th>
              <th className="px-6 py-3">Customer</th>
              <th className="px-6 py-3">Due Date</th>
              <th className="px-6 py-3">Total</th>
              <th className="px-6 py-3">Balance Due</th>
              <th className="px-4 py-3">Payment status</th>
              <th className="sticky right-0 bg-slate-900 px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-slate-500">Loading invoices...</td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center justify-center gap-4">
                    <FloatingLedgerIcon />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-400 text-depth-subtle">No invoices found</p>
                      <p className="text-xs text-slate-500">Create your first invoice to get started.</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 font-semibold text-indigo-400"><button disabled={opening} title="Preview invoice" onClick={() => handleOpenPrint(inv, "preview")}>{inv.invoiceNumber}</button></td>
                  <td className="px-6 py-4 font-medium text-slate-200">{inv.customer?.displayName}</td>
                  <td className="px-6 py-4 text-slate-400">{new Date(inv.dueDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4 font-semibold text-slate-200 whitespace-nowrap">{inv.currency} {Number(inv.total).toFixed(2)}</td>
                  <td className="px-6 py-4 font-semibold text-slate-200 whitespace-nowrap">{inv.currency} {Number(inv.balanceDue).toFixed(2)}
                    <div className="text-xs font-normal text-emerald-300">Paid {inv.currency} {Number(inv.amountPaid).toFixed(2)}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                        inv.status === "PAID"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : inv.status === "ISSUED" || inv.status === "PARTIALLY_PAID" || inv.status === "OVERDUE"
                          ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                          : inv.status === "VOID" || inv.status === "CANCELLED"
                          ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                          : "bg-white/5 text-slate-400 border-white/10"
                      }`}
                    >
                      {["ISSUED", "OVERDUE", "PARTIALLY_PAID"].includes(inv.status)
                        ? Number(inv.balanceDue) === 0 ? "No balance" : Number(inv.amountPaid) > 0 ? "Partially paid" : "Unpaid"
                        : inv.status === "PAID" ? "Paid" : inv.status}
                    </span>
                    {inv.status === "OVERDUE" && <div className="text-xs text-rose-300">Overdue</div>}
                  </td>
                  <td className="sticky right-0 bg-slate-900 px-3 py-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-3">
                      {["ISSUED", "PARTIALLY_PAID", "OVERDUE"].includes(inv.status) && Number(inv.balanceDue) > 0 && (
                        <button onClick={() => {
                          setNotice(""); setPaymentError(""); setPaying(inv);
                          paymentDialog.current?.showModal();
                        }} className="rounded-md bg-emerald-500/15 px-2 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30">
                          Record Payment
                        </button>
                      )}
                      <button type="button" disabled={opening} onClick={() => openForm(inv)}
                        title="Edit invoice"
                        className="inline-flex items-center gap-1 rounded-md bg-indigo-500/20 px-2 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/40 disabled:opacity-50">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button disabled={opening} onClick={() => handleOpenPrint(inv, "print")}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 hover:text-white">
                        <Printer className="h-3.5 w-3.5" /> Print
                      </button>
                      <button disabled={opening} onClick={() => handleOpenPrint(inv, "save")} title="Download receipt as PDF"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-white">
                        <Download className="h-3.5 w-3.5" /> Save
                      </button>
                    {inv.status === "DRAFT" && (
                      <button
                        onClick={() => handleIssueInvoice(inv.id)}
                        className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                      >
                        Issue
                      </button>
                    )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Modal — glass backdrop + glass panel */}
      {showCreateModal && (
        <dialog ref={editor} aria-labelledby="invoice-editor-title"
          onCancel={event => { if (submitting) event.preventDefault(); else setShowCreateModal(false); }}
          className="m-auto w-[min(94vw,768px)] rounded-2xl bg-slate-900 text-slate-200 shadow-glass-lg p-6 max-h-[90vh] overflow-y-auto border border-indigo-500/20 backdrop:bg-black/70">
            <h2 id="invoice-editor-title" className="text-lg font-bold text-white mb-4 text-depth">{editing ? "Edit " + editing.invoiceNumber : "Create Sales Invoice"}</h2>

            <form onSubmit={handleSaveInvoice} className="space-y-4">
              {locked && <p>This invoice is {editing.status.toLowerCase()} and cannot be changed.</p>}
              {notesOnly && <p>This invoice is paid in full. You can edit receipt notes. Amounts, items and payments are locked.</p>}
              {!locked && !notesOnly && <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400">Customer *</label>
                  <select
                    required
                    disabled={Number(editing?.amountPaid) > 0}
                    value={selectedCustomer}
                    onChange={(e) => setSelectedCustomer(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/10 glass-input p-2 text-sm text-slate-200"
                  >
                    <option value="">Select Customer...</option>
                    {editing && !customers.some(c => c.id === editing.customerId) && (
                      <option value={editing.customerId}>{editing.customer.displayName}</option>
                    )}
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName} ({c.customerNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400">Issue Date *</label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/10 glass-input p-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/10 glass-input p-2 text-sm text-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Line Items</label>
                <div className="space-y-3">
                  {lines.map((line, idx) => (
                    <div key={idx} className="flex flex-wrap gap-2 items-center glass-surface p-3 rounded-lg border border-white/5">
                      <select
                        value={line.productId ?? ""}
                        onChange={(e) => handleProductSelect(idx, e.target.value)}
                        className="w-1/3 rounded-lg border border-white/10 glass-input p-1.5 text-xs text-slate-200"
                      >
                        <option value="">Select Item (Optional)...</option>
                        {line.productId && !products.some(p => p.id === line.productId) && (
                          <option value={line.productId}>{line.product?.name || line.description}</option>
                        )}
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} - PKR {Number(p.sellingPrice).toFixed(2)}
                          </option>
                        ))}
                      </select>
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
                      <input
                        type="number"
                        placeholder="Price (PKR)"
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
                      {lines.length > 1 && <button type="button" className="text-xs text-rose-300"
                        onClick={() => setLines(lines.filter((_, i) => i !== idx))}>Remove</button>}
                      {editing && <div className="flex gap-3 w-full text-xs text-slate-300">
                        <label>Discount (PKR) <input type="number" min="0" step="0.01" required className="glass-input w-24 rounded p-1"
                          value={line.discount} onChange={e => setLines(lines.map((l,i) => i === idx ? {...l, discount: Number(e.target.value)} : l))} /></label>
                        <label>Tax (%) <input type="number" min="0" step="any" required className="glass-input w-20 rounded p-1"
                          value={line.taxRate} onChange={e => setLines(lines.map((l,i) => i === idx ? {...l, taxRate: Number(e.target.value)} : l))} /></label>
                      </div>}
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

              </>}
              {editing && !locked && <label className="block text-xs text-slate-300">Notes
                <textarea className="mt-1 w-full rounded-lg glass-input p-2" value={notes} onChange={e => setNotes(e.target.value)} />
              </label>}
              {error && <div role="alert" className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-300">{error}</div>}
              <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  disabled={submitting} onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-white/10 glass-surface px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-white/5 transition-colors"
                >
                  {locked ? "Close" : "Cancel"}
                </button>
                {!locked && <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-700 px-4 py-2 text-sm font-semibold text-white bevel-raised hover:from-indigo-400 hover:to-indigo-600 hover:shadow-glow-indigo disabled:opacity-50 transition-all duration-150"
                >
                  {submitting ? "Saving..." : editing ? "Save Changes" : "Save Invoice"}
                </button>}
                {!editing && <button type="submit" value="preview" disabled={submitting}
                  className="rounded-lg border border-indigo-400/40 px-4 py-2 text-sm font-semibold text-indigo-200">
                  Save &amp; Preview
                </button>}

              </div>
            </form>
        </dialog>
      )}

      {/* Invoice Print & Save Modal */}
      <dialog ref={paymentDialog} aria-labelledby="payment-title" onCancel={e => { if (submitting) e.preventDefault(); }}
        onClose={() => setPaying(null)} className="m-auto w-[min(92vw,420px)] rounded-2xl border border-white/10 bg-slate-900 p-6 text-white shadow-xl backdrop:bg-black/70">
        {paying && <form onSubmit={recordPayment} className="space-y-4 text-sm">
          <h2 id="payment-title" className="text-lg font-bold">Record Payment · {paying.invoiceNumber}</h2>
          <p>{paying.customer.displayName} · Balance due <strong>{paying.currency} {Number(paying.balanceDue).toFixed(2)}</strong></p>
          <label className="block">Amount received ({paying.currency})
            <input autoFocus name="amount" type="number" required min="0.01" step="0.01" max={Number(paying.balanceDue)}
              defaultValue={Number(paying.balanceDue).toFixed(2)} className="mt-1 w-full rounded-lg glass-input p-2" />
          </label>
          <p className="text-xs text-slate-300">Enter a smaller amount for a partial payment. Only record money you have received.</p>
          <label className="block">Payment method
            <select required name="method" defaultValue="" className="mt-1 w-full rounded-lg bg-slate-800 p-2">
              <option value="" disabled>Select method</option>
              <option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank transfer</option>
              <option value="CARD">Card</option><option value="CHEQUE">Cheque</option><option value="OTHER">Other</option>
            </select>
          </label>
          <label className="block">Payment date
            <input type="date" required name="date" defaultValue={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)} className="mt-1 w-full rounded-lg glass-input p-2" />
          </label>
          <label className="block">Reference (optional)<input name="reference" className="mt-1 w-full rounded-lg glass-input p-2" /></label>
          {paymentError && <p role="alert" className="text-rose-300">{paymentError}</p>}
          <div className="flex justify-end gap-4">
            <button type="button" disabled={submitting} onClick={() => paymentDialog.current?.close()}>Cancel</button>
            <button disabled={submitting} className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold hover:bg-emerald-600">{submitting ? "Saving..." : "Confirm Payment"}</button>
          </div>
        </form>}
      </dialog>
      <InvoicePrintModal
        invoice={printInvoice}
        action={action}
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
