import { waitForInvoice } from "./print-invoice";

export async function saveInvoicePdf(invoiceNumber: string) {
  const receipt = document.getElementById("invoice-printable-area");
  if (!receipt) throw new Error("Receipt unavailable");
  const [{ toCanvas }, { PDFDocument }] = await Promise.all([
    import("html-to-image"), import("pdf-lib"), waitForInvoice(),
  ]);
  const pdf = await PDFDocument.create();
  pdf.setTitle(invoiceNumber);
  const width = 80 * 72 / 25.4;
  const box = receipt.getBoundingClientRect();
  // Split long rolls at row boundaries before rasterizing to limit canvas memory.
  const breaks = Array.from(receipt.querySelectorAll("tbody tr, dl, svg"))
    .map(el => Math.floor(el.getBoundingClientRect().top - box.top));
  for (let top = 0; top < receipt.scrollHeight;) {
    const limit = Math.min(top + 1800, receipt.scrollHeight);
    const bottom = limit === receipt.scrollHeight ? limit :
      breaks.filter(y => y > top && y <= limit).pop() ?? limit;
    const canvas = await toCanvas(receipt, {
      pixelRatio: 3, width: box.width, height: bottom - top, skipFonts: true,
      style: { transform: `translateY(-${top}px)`, height: `${receipt.scrollHeight}px`, margin: "0", boxShadow: "none" },
      backgroundColor: "#ffffff",
    });
    const image = await pdf.embedPng(canvas.toDataURL("image/png"));
    const height = width * image.height / image.width;
    pdf.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
    top = bottom;
  }
  const bytes = new Uint8Array(await pdf.save());
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
