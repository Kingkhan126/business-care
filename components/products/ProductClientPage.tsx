"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Tabs, TabList, TabTrigger, TabContent } from "@/components/ui/Tabs";
import { Dialog } from "@/components/ui/Dialog";
import { Package, Pencil, Plus, Tag } from "lucide-react";


interface ProductItem {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  trackInventory: boolean;
  costPrice: number | string;
  sellingPrice: number | string;
  currency: string;
  status: "ACTIVE" | "INACTIVE";
  category?: { name: string } | null;
  unitOfMeasure?: { name: string; symbol: string } | null;
}

interface ServiceItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  costPrice: number | string;
  sellingPrice: number | string;
  currency: string;
  status: "ACTIVE" | "INACTIVE";
  category?: { name: string } | null;
}

interface ProductClientPageProps {
  canEdit: boolean;
  initialProducts: ProductItem[];
  initialServices: ServiceItem[];
}

export function ProductClientPage({ canEdit, initialProducts, initialServices }: ProductClientPageProps) {
  const [products, setProducts] = React.useState<ProductItem[]>(initialProducts);
  const [services, setServices] = React.useState<ServiceItem[]>(initialServices);
  const [editor, setEditor] = React.useState<
    { kind: "products"; item?: ProductItem } | { kind: "services"; item?: ServiceItem } | null
  >(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const product = editor?.kind === "products";
  const item = editor?.item;
  const label = product ? "Physical Product" : "Service Item";

  function closeEditor() {
    if (saving) return;
    setEditor(null);
    setError("");
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor || saving) return;
    const form = new FormData(e.currentTarget);
    const fields = {
      [product ? "sku" : "code"]: String(form.get("identifier")).trim(),
      name: String(form.get("name")).trim(),
      costPrice: Number(form.get("costPrice")),
      sellingPrice: Number(form.get("sellingPrice")),
    };
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const path = "/api/" + editor.kind + (item ? "/" + encodeURIComponent(item.id) : "");
      const response = await fetch(path, {
        method: item ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item ? fields : { ...fields, currency: "PKR", description: "" }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.details?.[0]?.message || saved.error || "Could not save changes.");
      // Keep related category and unit data that the update response omits.
      const merge = <T extends { id: string }>(rows: T[]): T[] =>
        item ? rows.map(row => row.id === item.id ? { ...row, ...saved } : row) : [saved, ...rows];
      if (product) setProducts(merge);
      else setServices(merge);
      setNotice(saved.name + (item ? " updated." : " added."));
      setEditor(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Products & Services Catalog
          </h1>
          <p className="text-xs text-slate-400">
            Manage physical products, SKUs, inventory tracking flags, and non-stock service items.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setEditor({ kind: "services" })} variant="secondary" className="text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Service
          </Button>
          <Button onClick={() => setEditor({ kind: "products" })} className="text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Physical Product
          </Button>
        </div>
      </div>

      {notice && !editor && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
      <Tabs defaultValue="products">
        <TabList className="bg-slate-800/80 border border-slate-700/60 p-1 rounded-lg">
          <TabTrigger value="products" className="text-xs text-slate-300">
            Physical Products ({products.length})
          </TabTrigger>
          <TabTrigger value="services" className="text-xs text-slate-300">
            Non-Stock Services ({services.length})
          </TabTrigger>
        </TabList>

        {/* Physical Products Tab */}
        <TabContent value="products">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-5 w-5 text-indigo-400" /> Physical Product Catalog
              </CardTitle>
            </CardHeader>
            <CardContent>
              {products.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No physical products found. Click Add Physical Product to create your first item.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Cost Price</TableHead>
                      <TableHead>Selling Price</TableHead>
                      <TableHead>Track Inventory</TableHead>
                      <TableHead>Status</TableHead>
                      {canEdit && <TableHead>Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs font-semibold text-indigo-400">
                          {p.sku}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-white">{p.name}</span>
                            {p.category && <span className="text-[11px] text-slate-300">{p.category.name}</span>}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-slate-300">PKR {Number(p.costPrice).toFixed(2)}</TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-emerald-400">PKR {Number(p.sellingPrice).toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant={p.trackInventory ? "info" : "default"}>
                            {p.trackInventory ? "Tracked" : "Non-tracked"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={p.status === "ACTIVE" ? "success" : "default"}>
                            {p.status}
                          </Badge>
                        </TableCell>
                        {canEdit && (
                          <TableCell>
                            <Button size="sm" variant="outline" className="gap-1.5 text-white"
                              aria-label={"Edit " + p.name} onClick={() => setEditor({ kind: "products", item: p })}>
                              <Pencil aria-hidden="true" className="h-3.5 w-3.5" /> Edit
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabContent>

        {/* Services Tab */}
        <TabContent value="services">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Tag className="h-5 w-5 text-indigo-400" /> Non-Stock Services
              </CardTitle>
            </CardHeader>
            <CardContent>
              {services.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No services found. Click Add Service to create your first service item.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service Code</TableHead>
                      <TableHead>Service Name</TableHead>
                      <TableHead>Cost Price</TableHead>
                      <TableHead>Selling Rate</TableHead>
                      <TableHead>Status</TableHead>
                      {canEdit && <TableHead>Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs font-semibold text-indigo-400">
                          {s.code}
                        </TableCell>
                        <TableCell className="font-medium text-white">{s.name}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-300">PKR {Number(s.costPrice).toFixed(2)}</TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-emerald-400">PKR {Number(s.sellingPrice).toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant={s.status === "ACTIVE" ? "success" : "default"}>
                            {s.status}
                          </Badge>
                        </TableCell>
                        {canEdit && (
                          <TableCell>
                            <Button size="sm" variant="outline" className="gap-1.5 text-white"
                              aria-label={"Edit " + s.name} onClick={() => setEditor({ kind: "services", item: s })}>
                              <Pencil aria-hidden="true" className="h-3.5 w-3.5" /> Edit
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabContent>
      </Tabs>

      {editor && (
        <Dialog isOpen onClose={closeEditor} title={(item ? "Edit " : "Add ") + label}>
          <form onSubmit={save} className="space-y-4">
            {error && <div role="alert" className="rounded-lg border border-red-400/40 bg-red-950/50 p-3 text-sm text-red-200">{error}</div>}
            <fieldset disabled={saving} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label={product ? "SKU *" : "Service Code *"} name="identifier" required
                defaultValue={editor.kind === "products" ? editor.item?.sku : editor.item?.code}
                placeholder={product ? "PROD-001" : "SRV-CONSULT"} />
              <Input label={product ? "Product Name *" : "Service Name *"} name="name" required minLength={2}
                defaultValue={item?.name} placeholder={product ? "Wireless Mouse" : "IT Support (Hourly)"} />
              <Input label="Cost Price (PKR)" name="costPrice" type="number" required min="0" step="0.01"
                defaultValue={item?.costPrice ?? 0} />
              <Input label={product ? "Selling Price (PKR)" : "Selling Rate (PKR)"} name="sellingPrice"
                type="number" required min="0" step="0.01" defaultValue={item?.sellingPrice ?? 0} />
            </fieldset>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" disabled={saving} onClick={closeEditor}>Cancel</Button>
              <Button type="submit" isLoading={saving}>{item ? "Save Changes" : product ? "Save Product" : "Save Service"}</Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
