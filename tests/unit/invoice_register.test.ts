import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { InvoiceRegister } from "@/components/invoices/InvoiceRegister";
import type { SalesInvoice } from "@/app/(dashboard)/invoices/page";
import { Permissions } from "@/components/layout/AppShell";

function render(permissions: string[] = []) {
  const rows = ["DRAFT", "VOID", "PAID", "ISSUED", "PARTIALLY_PAID"].map(
    (status, i) => ({
      id: String(i),
      invoiceNumber: "INV-" + i,
      status,
      customer: { displayName: "Customer" },
      issueDate: "2025-01-01",
      dueDate: i === 3 ? "2025-02-01" : "2099-01-01",
      currency: i === 4 ? "EUR" : "PKR",
      total: 100,
      amountPaid: i === 2 ? 100 : i === 4 ? 25 : 0,
      balanceDue: i === 2 ? 0 : i === 4 ? 75 : 100,
    }),
  ) as SalesInvoice[];
  return renderToStaticMarkup(
    React.createElement(
      Permissions.Provider,
      { value: permissions },
      React.createElement(InvoiceRegister, {
        rows,
        currency: "PKR",
        loading: false,
        busy: false,
        error: "",
        open: vi.fn(),
        retry: vi.fn(),
        issue: vi.fn(),
        edit: vi.fn(),
        pay: vi.fn(),
        voidInvoice: vi.fn(),
      }),
    ),
  );
}
it("excludes drafts and voids, separates currencies and shows overdue balances", () => {
  const metrics = render()
    .split("</article>")
    .map((html) => html.replace(/<[^>]+>/g, ""));
  expect(metrics[0]).toContain("PKR 200.00");
  expect(metrics[0]).toContain("EUR 100.00");
  expect(metrics[1]).toContain("EUR 25.00");
  expect(metrics[2]).toContain("EUR 75.00");
  expect(metrics[3]).toContain("PKR 100.00");
  expect(metrics[3]).toContain("1 past due");
});
it("only shows invoice creation to permitted users", () => {
  expect(render()).not.toContain("Create Invoice");
  expect(render(["invoices.create"])).toContain("Create Invoice");
});
