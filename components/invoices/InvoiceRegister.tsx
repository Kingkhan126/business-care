"use client";
import React, { useMemo, useState, useContext } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileText,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  Search,
  Send,
  SlidersHorizontal,
  Wallet,
  Ban,
} from "lucide-react";
import { Permissions } from "@/components/layout/AppShell";
import type { SalesInvoice } from "@/app/(dashboard)/invoices/page";

const statuses = [
  "All Invoices",
  "Draft",
  "Unpaid",
  "Partially Paid",
  "Paid",
  "Overdue",
  "Void",
];
const tones = ["", "neutral", "info", "warning", "success", "danger", "void"];
const columns = [
  "Invoice number",
  "Customer",
  "Invoice date",
  "Due date",
  "Total amount",
  "Balance due",
  "Status",
];
const format = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const money = (currency: string, value: number) =>
  currency + " " + format.format(value);
const date = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const inactive = (r: SalesInvoice) => ["VOID", "CANCELLED"].includes(r.status);
function state(r: SalesInvoice, today: string) {
  if (inactive(r)) return 6;
  if (r.status === "DRAFT") return 1;
  if (r.status === "PAID") return 4;
  if (
    Number(r.balanceDue) > 0 &&
    (r.status === "OVERDUE" || r.dueDate.slice(0, 10) < today)
  )
    return 5;
  return Number(r.amountPaid) > 0 ? 3 : 2;
}
function csv(rows: (string | number)[][]) {
  const text = rows
    .map((row) =>
      row
        .map((value) => {
          const raw = String(value);
          const safe =
            typeof value === "string" && /^\s*[=+@-]/.test(raw)
              ? "'" + raw
              : raw;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "invoices.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
type Props = {
  rows: SalesInvoice[];
  loading: boolean;
  busy: boolean;
  currency: string;
  error: string;
  retry: () => void;
  edit: (r: SalesInvoice | null, duplicate?: boolean) => void;
  open: (r: SalesInvoice, mode: "preview" | "save" | "print") => void;
  pay: (r: SalesInvoice) => void;
  issue: (id: string) => void;
  voidInvoice: (id: string) => void;
};
export function InvoiceRegister({
  rows,
  loading,
  busy,
  currency,
  error,
  retry,
  edit,
  open,
  pay,
  issue,
  voidInvoice,
}: Props) {
  const permissions = useContext(Permissions);
  const create = permissions.includes("invoices.create"),
    update = permissions.includes("invoices.update");
  const [tab, setTab] = useState(0),
    [query, setQuery] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const [advanced, setAdvanced] = useState(false),
    [unit, setUnit] = useState(""),
    [min, setMin] = useState("");
  const [sort, setSort] = useState(-1),
    [desc, setDesc] = useState(false),
    [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]),
    [hidden, setHidden] = useState<number[]>([]);
  const [active, setActive] = useState<SalesInvoice | null>(null);
  const popup = React.useRef<HTMLDialogElement>(null);
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const currencies = useMemo(
    () => Array.from(new Set(rows.map((r) => r.currency))),
    [rows],
  );
  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!from || r.issueDate.slice(0, 10) >= from) &&
          (!to || r.issueDate.slice(0, 10) <= to) &&
          (!unit || r.currency === unit) &&
          (!min || Number(r.total) >= Number(min)) &&
          [
            r.invoiceNumber,
            r.customer?.displayName,
            r.customer?.legalName,
          ].some((name) =>
            name?.toLowerCase().includes(query.trim().toLowerCase()),
          ),
      ),
    [rows, query, from, to, unit, min],
  );
  const groups = useMemo(
    () =>
      statuses.map((_, i) =>
        i ? filtered.filter((r) => state(r, today) === i) : filtered,
      ),
    [filtered, today],
  );
  const ordered = useMemo(() => {
    const values = (r: SalesInvoice) => [
      r.invoiceNumber,
      r.customer?.displayName || "",
      r.issueDate,
      r.dueDate,
      Number(r.total),
      Number(r.balanceDue),
      state(r, today),
    ];
    return sort < 0
      ? groups[tab]
      : [...groups[tab]].sort((a, b) => {
          const x = values(a)[sort],
            y = values(b)[sort];
          return (
            (desc ? -1 : 1) *
            (typeof x === "number"
              ? x - Number(y)
              : x.localeCompare(String(y), undefined, { numeric: true }))
          );
        });
  }, [groups, tab, sort, desc, today]);
  const start =
    Math.min(page, Math.max(0, Math.ceil(ordered.length / 15) - 1)) * 15;
  const visible = ordered.slice(start, start + 15);
  const selection = useMemo(() => new Set(selected), [selected]);
  const checked = ordered.filter((r) => selection.has(r.id));
  const allChecked =
    visible.length > 0 && visible.every((r) => selection.has(r.id));
  function reset() {
    setTab(0);
    setQuery("");
    setFrom("");
    setTo("");
    setUnit("");
    setMin("");
    setPage(0);
    setSelected([]);
    setSort(-1);
    setHidden([]);
  }
  function exportRows() {
    csv([
      [
        "Invoice",
        "Customer",
        "Invoice date",
        "Due date",
        "Currency",
        "Total",
        "Received",
        "Balance due",
        "Status",
      ],
      ...(checked.length ? checked : ordered).map((r) => [
        r.invoiceNumber,
        r.customer?.displayName || "",
        r.issueDate.slice(0, 10),
        r.dueDate.slice(0, 10),
        r.currency,
        Number(r.total),
        Number(r.amountPaid),
        Number(r.balanceDue),
        r.status,
      ]),
    ]);
  }
  const booked = useMemo(
    () => filtered.filter((r) => !inactive(r) && r.status !== "DRAFT"),
    [filtered],
  );
  const totals = (key: "total" | "amountPaid" | "balanceDue", late = false) => {
    const sums = new Map<string, number>();
    for (const r of booked)
      sums.set(
        r.currency,
        (sums.get(r.currency) || 0) +
          (late && state(r, today) !== 5
            ? 0
            : Math.round(Number(r[key]) * 100)),
      );
    if (!sums.size) sums.set(unit || currency, 0);
    return [...sums].map(([code, n]) => (
      <span key={code} className="block">
        <span className="text-[.66em] font-medium text-slate-400">{code}</span>{" "}
        {format.format(n / 100)}
      </span>
    ));
  };
  const metrics = [
    {
      title: "Total invoiced",
      icon: FileText,
      value: totals("total"),
      hint: booked.length + " issued or settled",
    },
    {
      title: "Total received",
      icon: CheckCircle2,
      value: totals("amountPaid"),
      hint: groups[4].length + " paid in full",
    },
    {
      title: "Outstanding",
      icon: Wallet,
      value: totals("balanceDue"),
      hint:
        booked.filter((r) => Number(r.balanceDue) > 0).length +
        " with a balance",
    },
    {
      title: "Overdue",
      icon: CalendarClock,
      value: totals("balanceDue", true),
      hint: groups[5].length + " past due",
    },
  ];
  const menu = (label: string, Icon: typeof Eye, action: () => void) => (
    <button
      className="menu-row"
      onClick={() => {
        popup.current?.close();
        action();
      }}
    >
      <Icon />
      {label}
    </button>
  );
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Invoices</h1>
          <p>Manage invoices and track customer payments.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            className="control"
            disabled={!ordered.length || loading || !!error}
            onClick={exportRows}
            title="Download CSV"
          >
            <Download />
            Export{checked.length ? " (" + checked.length + ")" : ""}
          </button>
          {create && (
            <button
              className="control action-primary"
              onClick={() => edit(null)}
            >
              <Plus />
              Create Invoice
            </button>
          )}
        </div>
      </div>
      {error ? (
        <div role="alert" className="danger rounded-lg p-4">
          {error}{" "}
          <button onClick={retry} className="underline">
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="stats invoice-stats">
            {metrics.map(({ title, icon: Icon, value, hint }, i) => (
              <article key={title} className="metric panel">
                <div>
                  {title}
                  <Icon
                    size={18}
                    className={
                      [
                        "text-indigo-300",
                        "text-emerald-400",
                        "text-blue-400",
                        "text-rose-400",
                      ][i]
                    }
                  />
                </div>
                {loading ? (
                  <div className="h-10 rounded bg-white/5 mt-3" />
                ) : (
                  <>
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </>
                )}
              </article>
            ))}
          </div>
          <section className="panel register" aria-label="Invoice directory">
            <div className="register-tabs">
              {statuses.map((s, i) => (
                <button
                  key={s}
                  aria-pressed={tab === i}
                  onClick={() => {
                    setTab(i);
                    setPage(0);
                    setSelected([]);
                  }}
                >
                  {s}
                  <span>{loading ? "–" : groups[i].length}</span>
                </button>
              ))}
            </div>
            <div
              className="register-tools"
              onChange={() => {
                setPage(0);
                setSelected([]);
              }}
            >
              <label className="relative flex-1 min-w-[190px]">
                <Search
                  size={16}
                  className="absolute left-3 top-3 text-slate-500"
                />
                <input
                  type="search"
                  className="pl-9 pr-2 w-full"
                  aria-label="Search invoices"
                  placeholder="Search invoice or customer"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-400">
                From
                <input
                  className="px-2"
                  type="date"
                  value={from}
                  max={to}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-400">
                To
                <input
                  className="px-2"
                  type="date"
                  min={from}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
              <button
                className="control"
                aria-expanded={advanced}
                onClick={() => setAdvanced(!advanced)}
              >
                <SlidersHorizontal />
                Filters{unit || min ? " •" : ""}
              </button>
              <button
                className="text-[var(--link)] text-[13px] p-2"
                onClick={reset}
              >
                Reset
              </button>
              {advanced && (
                <div className="w-full flex flex-wrap items-center gap-4 py-2 text-xs">
                  <select
                    aria-label="Currency"
                    className="px-2"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="">All currencies</option>
                    {currencies.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    aria-label="Minimum total"
                    type="number"
                    min="0"
                    className="px-2 w-40"
                    placeholder="Minimum total"
                    value={min}
                    onChange={(e) => setMin(e.target.value)}
                  />
                  {columns.slice(1, 6).map((c, i) => (
                    <label key={c} className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!hidden.includes(i + 1)}
                        onChange={() =>
                          setHidden(
                            hidden.includes(i + 1)
                              ? hidden.filter((h) => h !== i + 1)
                              : [...hidden, i + 1],
                          )
                        }
                      />
                      {c}
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div className="max-h-[60vh] overflow-auto">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Select page"
                        disabled={!visible.length}
                        ref={(node) => {
                          if (node)
                            node.indeterminate =
                              !allChecked &&
                              visible.some((r) => selection.has(r.id));
                        }}
                        checked={allChecked}
                        onChange={() =>
                          setSelected(
                            allChecked
                              ? selected.filter(
                                  (id) => !visible.some((r) => r.id === id),
                                )
                              : Array.from(
                                  new Set([
                                    ...selected,
                                    ...visible.map((r) => r.id),
                                  ]),
                                ),
                          )
                        }
                      />
                    </th>
                    {columns.map(
                      (c, i) =>
                        !hidden.includes(i) && (
                          <th
                            key={c}
                            aria-sort={
                              sort === i
                                ? desc
                                  ? "descending"
                                  : "ascending"
                                : "none"
                            }
                            className={i === 4 || i === 5 ? "text-right" : ""}
                          >
                            <button
                              className="inline-flex items-center gap-1 py-2"
                              onClick={() => {
                                setSort(i);
                                setDesc(sort === i && !desc);
                                setPage(0);
                              }}
                            >
                              {c}
                              {sort !== i ? (
                                <ArrowUpDown size={12} />
                              ) : desc ? (
                                <ArrowDown size={12} />
                              ) : (
                                <ArrowUp size={12} />
                              )}
                            </button>
                          </th>
                        ),
                    )}
                    <th className="sticky right-0 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading &&
                    visible.map((r) => {
                      const i = state(r, today);
                      return (
                        <tr key={r.id} data-selected={selection.has(r.id)}>
                          <td>
                            <input
                              aria-label={"Select " + r.invoiceNumber}
                              type="checkbox"
                              checked={selection.has(r.id)}
                              onChange={() =>
                                setSelected(
                                  selection.has(r.id)
                                    ? selected.filter((id) => id !== r.id)
                                    : [...selected, r.id],
                                )
                              }
                            />
                          </td>
                          <td>
                            <button
                              disabled={busy}
                              className="font-medium text-[var(--link)] hover:underline py-2"
                              onClick={() => open(r, "preview")}
                            >
                              {r.invoiceNumber}
                            </button>
                          </td>
                          {!hidden.includes(1) && (
                            <td
                              className="text-white max-w-[220px] truncate"
                              title={r.customer?.displayName}
                            >
                              {r.customer?.displayName}
                            </td>
                          )}
                          {!hidden.includes(2) && <td>{date(r.issueDate)}</td>}
                          {!hidden.includes(3) && (
                            <td className={i === 5 ? "text-rose-300" : ""}>
                              {date(r.dueDate)}
                            </td>
                          )}
                          {!hidden.includes(4) && (
                            <td className="text-right text-white font-medium">
                              {money(r.currency, r.total)}
                            </td>
                          )}
                          {!hidden.includes(5) && (
                            <td className="text-right">
                              {money(r.currency, r.balanceDue)}
                              {Number(r.amountPaid) > 0 && (
                                <small className="block text-emerald-300">
                                  Paid {money(r.currency, r.amountPaid)}
                                </small>
                              )}
                            </td>
                          )}
                          <td>
                            <span className={"status " + tones[i]}>
                              {r.status === "CANCELLED"
                                ? "Cancelled"
                                : i === 2 && Number(r.balanceDue) === 0
                                  ? "No balance"
                                  : statuses[i]}
                            </span>
                          </td>
                          <td className="sticky right-0 text-center">
                            <button
                              className="icon-btn"
                              aria-label={"Actions for " + r.invoiceNumber}
                              title="Invoice actions"
                              disabled={busy}
                              onClick={(e) => {
                                const box =
                                  e.currentTarget.getBoundingClientRect();
                                setActive(r);
                                if (popup.current) {
                                  popup.current.style.right =
                                    Math.max(8, window.innerWidth - box.right) +
                                    "px";
                                  popup.current.style.top =
                                    Math.max(
                                      8,
                                      Math.min(
                                        box.bottom + 4,
                                        window.innerHeight - 332,
                                      ),
                                    ) + "px";
                                  popup.current.showModal();
                                  requestAnimationFrame(() =>
                                    popup.current
                                      ?.querySelector("button")
                                      ?.focus(),
                                  );
                                }
                              }}
                            >
                              <MoreHorizontal size={19} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            {loading ? (
              <div role="status" className="space-y-4 p-5">
                <span className="sr-only">Loading invoices</span>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white/5 h-6 rounded" />
                ))}
              </div>
            ) : (
              !visible.length && (
                <div className="text-center py-12 text-slate-400">
                  <FileText className="mx-auto mb-3" size={26} />
                  {rows.length
                    ? "No invoices match these filters."
                    : "No invoices yet."}
                </div>
              )
            )}
            <div className="flex items-center justify-between gap-2 p-3 px-4 text-xs text-slate-400 border-t border-[var(--edge)]">
              <span>
                {ordered.length ? start + 1 : 0}–{start + visible.length} of{" "}
                {ordered.length} invoices
              </span>
              <div className="flex gap-2 items-center">
                <button
                  className="icon-btn"
                  aria-label="Previous page"
                  disabled={!start}
                  onClick={() => setPage(start / 15 - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                {1 + start / 15} / {Math.max(1, Math.ceil(ordered.length / 15))}
                <button
                  className="icon-btn"
                  aria-label="Next page"
                  disabled={start + 15 >= ordered.length}
                  onClick={() => setPage(start / 15 + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </section>
        </>
      )}
      <dialog
        ref={popup}
        aria-label="Invoice actions"
        className="invoice-menu"
        onClick={(e) => {
          if (e.target === popup.current) popup.current.close();
        }}
      >
        {active && (
          <>
            {menu("View", Eye, () => open(active, "preview"))}
            {!inactive(active) &&
              update &&
              menu("Edit", Pencil, () => edit(active))}
            {create &&
              menu(inactive(active) ? "Edit as Copy" : "Duplicate", Copy, () =>
                edit(active, true),
              )}
            {menu("Download PDF", Download, () => open(active, "save"))}
            {menu("Print", Printer, () => open(active, "print"))}
            {update &&
              active.status === "DRAFT" &&
              menu("Issue invoice", Send, () => {
                if (
                  window.confirm(
                    "Issue " +
                      active.invoiceNumber +
                      " and deduct tracked stock?",
                  )
                )
                  issue(active.id);
              })}
            {update &&
              ["DRAFT", "ISSUED"].includes(active.status) &&
              Number(active.amountPaid) === 0 &&
              menu("Void invoice", Ban, () => {
                if (
                  window.confirm(
                    "Void " +
                      active.invoiceNumber +
                      "? This clears the balance and reverses any issued stock. This cannot be undone.",
                  )
                )
                  voidInvoice(active.id);
              })}
            {permissions.includes("payments.create") &&
              [2, 3, 5].includes(state(active, today)) &&
              Number(active.balanceDue) > 0 &&
              menu("Record Payment", Wallet, () => pay(active))}
          </>
        )}
      </dialog>
    </>
  );
}
