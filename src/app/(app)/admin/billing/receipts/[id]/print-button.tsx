"use client";

/** Opens the browser's print dialog (save as PDF from there). */
export function PrintButton({ className }: { className: string }) {
  return <button type="button" onClick={() => window.print()} className={className}>Print or save PDF</button>;
}
