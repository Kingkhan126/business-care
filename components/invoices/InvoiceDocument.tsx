"use client";

import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { InvoiceLogo } from "./InvoiceLogo";
import styles from "./InvoiceDocument.module.css";

export interface InvoiceDocumentData {
  id: string;
  invoiceNumber: string;
  currency?: string;
  issueDate: string;
  dueDate?: string;
  status: string;
  notes?: string | null;
  subtotal?: number | string;
  discountTotal?: number | string;
  taxTotal?: number | string;
  terms?: string | null;
  createdBy?: { name?: string | null } | null;
  paymentAllocations?: Array<{ payment: { status?: string; paymentMethod?: string | null; reference?: string | null } }>;
  total: number | string;
  amountPaid: number | string;
  balanceDue: number | string;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  cashierName?: string | null;
  organization?: { name: string; logoUrl?: string | null } | null;
  customer?: {
    displayName: string;
    legalName?: string | null;
    contactPerson?: string | null;
    email?: string | null;
    phone?: string | null;
    billingAddressLine1?: string | null;
    billingCity?: string | null;
    billingCountry?: string | null;
  } | null;
  lines?: Array<{
    id?: string;
    description: string;
    quantity: number;
    unitPrice: number | string;
    taxRate?: number | string;
    taxAmount?: number | string;
    discount?: number | string;
    total?: number | string;
    unit?: string | null;
    unitOfMeasure?: string | null;
    barcode?: string | null;
    product?: {
      name: string;
      sku: string;
      barcode?: string | null;
      unitOfMeasure?: { symbol: string } | null;
    } | null;
  }>;
}

const money = (value: number | string) => Number(value).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const paymentLabel = (value: string) => value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

export function InvoiceDocument({ invoice }: { invoice: InvoiceDocumentData }) {
  if (!invoice) return null;
  const date = new Date(invoice.issueDate);
  const validDate = !Number.isNaN(date.getTime());
  const formattedDate = validDate ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).replace(/ /g, "-") : "—";
  const formattedTime = validDate ? date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" }) : "—";
  const lines = invoice.lines || [];
  const subtotal = invoice.subtotal ?? lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unitPrice), 0);
  const discount = invoice.discountTotal ?? lines.reduce((sum, line) => sum + Number(line.discount || 0), 0);
  const tax = invoice.taxTotal ?? lines.reduce((sum, line) => sum + Number(line.taxAmount || 0), 0);
  const total = Number(invoice.total || 0);
  const paid = Number(invoice.amountPaid || 0);
  const due = Number(invoice.balanceDue ?? total);
  const payments = (invoice.paymentAllocations || []).filter(({ payment }) => payment.status === "COMPLETED");
  const methods = Array.from(new Set(payments.map(({ payment }) => payment.paymentMethod).filter(Boolean))) as string[];
  const method = invoice.paymentMethod ? paymentLabel(invoice.paymentMethod) : methods.length ? methods.map(paymentLabel).join(" / ") : "Not recorded";
  const reference = invoice.paymentReference || payments.map(({ payment }) => payment.reference).filter(Boolean).join(", ");
  const address = [invoice.customer?.billingAddressLine1, invoice.customer?.billingCity, invoice.customer?.billingCountry].filter(Boolean).join(", ") || "—";
  // Generate locally from the actual invoice; no customer details or third-party QR service.
  const currency = invoice.currency || "PKR";
  const qrValue = `${invoice.invoiceNumber} | Total: ${currency} ${money(total)} | Due: ${currency} ${money(due)}`;

  return (
    <div id="invoice-printable-area" className={styles.document}>
      <div className={styles.canvas}>
        <div className={styles.heading}>
          <div className={styles.logoRow}>
            <span aria-hidden="true" />
            <div className={styles.emblem} role="img" aria-label="AD CARE pharmacy medical emblem">
              {/* The existing brand artwork is reused, without embedding example invoice data. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/invoice/adcare-artwork.png" alt="" aria-hidden="true" loading="eager" decoding="sync" />
            </div>
            <span aria-hidden="true" />
          </div>
          <div className={styles.uploadedLogo}><InvoiceLogo logoUrl={invoice.organization?.logoUrl} name={invoice.organization?.name || "Business"} /></div>
          <h1>AD CARE Meds &amp; Pharmacy</h1>
          <p>Phase 3, Hayatabad, Peshawar</p>
          <p>WhatsApp: 0342-3010508</p>
        </div>
        <div className={styles.details}>
          <div className={styles.invoiceDate}><span><b>Invoice #:</b> {invoice.invoiceNumber || "—"}</span><span><b>Date:</b> {formattedDate}</span></div>
          <p><b>Customer:</b> {invoice.customer?.displayName || invoice.customer?.legalName || "—"}</p>
          <p><b>Address:</b> {address}</p>
          {invoice.customer?.phone && <p><b>Contact:</b> {invoice.customer.phone}</p>}
          <p><b>Payment:</b> {method}</p>
          {reference && <p><b>Reference:</b> {reference}</p>}
        </div>
        <table className={styles.items}>
          <colgroup><col style={{ width: "50%" }} /><col style={{ width: "10%" }} /><col style={{ width: "18%" }} /><col style={{ width: "22%" }} /></colgroup>
          <thead><tr><th scope="col">Item Description</th><th scope="col">Qty</th><th scope="col">Rate</th><th scope="col">Amount</th></tr></thead>
          <tbody>{lines.length ? lines.map((item, index) => {
            const quantity = Number(item.quantity);
            const lineDiscount = Number(item.discount || 0);
            const lineTax = Number(item.taxAmount || 0);
            const lineTotal = item.total ?? quantity * Number(item.unitPrice) - lineDiscount + lineTax;
            const unit = item.unitOfMeasure || item.unit || item.product?.unitOfMeasure?.symbol;
            return <tr key={item.id || index}>
              <td>{index + 1}. {item.description || item.product?.name || "—"}
                {unit && <small>Unit: {unit}</small>}
                {(lineDiscount !== 0 || lineTax !== 0) && <small>{lineDiscount !== 0 && `Discount: ${money(lineDiscount)}`}{lineDiscount !== 0 && lineTax !== 0 && " | "}{lineTax !== 0 && `Tax: ${money(lineTax)}`}</small>}
              </td>
              <td>{quantity.toLocaleString("en-PK", { maximumFractionDigits: 4 })}</td>
              <td>{money(item.unitPrice)}</td><td>{money(lineTotal)}</td>
            </tr>;
          }) : <tr><td colSpan={4}>No line items recorded.</td></tr>}</tbody>
        </table>
        <div className={styles.summary}>
          <dl>
            <div><dt>Sub-Total:</dt><dd>{money(subtotal)}</dd></div>
            <div><dt>Discount:</dt><dd>-{money(discount)}</dd></div>
            {Number(tax) !== 0 && <div><dt>Tax:</dt><dd>{money(tax)}</dd></div>}
            {paid !== 0 && <><div><dt>Total ({currency}):</dt><dd>{money(total)}</dd></div><div><dt>Paid:</dt><dd>{money(paid)}</dd></div></>}
            <div className={styles.payable}><dt>NET PAYABLE:</dt><dd>{currency} {money(due)}</dd></div>
          </dl>
        </div>
        <div className={styles.footer}>
          {(invoice.notes?.trim() || invoice.terms?.trim()) && <div className={styles.notes}>{invoice.notes?.trim() && <p>{invoice.notes}</p>}{invoice.terms?.trim() && <p>{invoice.terms}</p>}</div>}
          <QRCodeSVG value={qrValue} size={72} level="M" marginSize={4} title={`Receipt ${invoice.invoiceNumber}`} />
          <p>Thank you for trusting AD Care Pharmacy!</p>
          <p>Please check medicines &amp; expiry at delivery.</p>
          <p className={styles.audit}>{invoice.status.replace(/_/g, " ")} · {formattedTime}{(invoice.cashierName || invoice.createdBy?.name) && ` · ${invoice.cashierName || invoice.createdBy?.name}`}</p>
          <p className={styles.currency}>All amounts in {currency}</p>
        </div>
      </div>
    </div>
  );
}
