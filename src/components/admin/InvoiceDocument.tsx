"use client";

import React from "react";
import type { InvoiceRecord } from "@/lib/invoices";

function formatBDT(n: number): string {
  return `৳ ${Math.round(n).toLocaleString("en-US")}`;
}

function Letterhead() {
  return (
    <header className="w-full pb-3 mb-5 border-b-[1.5px] border-[#0877E8] flex items-center justify-between gap-4">
      <div className="flex items-center">
        <img
          src="/uploads/invoices/letterhead-wordmark.png"
          alt="Nexsolia — Nexus Solution for Intelligent Automation"
          className="h-[46px] w-auto object-contain"
        />
      </div>
      <div className="flex items-center">
        <img
          src="/uploads/invoices/letterhead-icon.png"
          alt="Nexsolia"
          className="h-[44px] w-auto object-contain"
        />
      </div>
    </header>
  );
}

function LetterFooter() {
  return (
    <footer className="w-full pt-3 mt-auto border-t-[1.5px] border-[#0877E8] text-center text-[11px] leading-[1.55] text-[#1E293B]">
      <div>
        House 860-861 (Level 1), Road 12, Avenue 3, Mirpur DOHS, Pallabi,
        Dhaka-1216, Bangladesh,
      </div>
      <div>Website: www.nexsolia.com</div>
      <div>
        Email:{" "}
        <a
          href="mailto:hello@nexsolia.com"
          className="text-[#0877E8] underline underline-offset-2"
        >
          hello@nexsolia.com
        </a>{" "}
        Call: +8801674873955, +8801789825487
      </div>
    </footer>
  );
}

export default function InvoiceDocument({
  invoice,
}: {
  invoice: InvoiceRecord;
}) {
  const subtotal = invoice.items.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.unit_price || 0),
    0
  );
  const discount = Math.max(0, Number(invoice.discount || 0));
  const afterDiscount = Math.max(0, subtotal - discount);
  const vatAmount =
    invoice.vat_percent > 0
      ? Math.round((afterDiscount * Number(invoice.vat_percent)) / 100)
      : 0;
  const grandTotal = afterDiscount + vatAmount;

  const statusBadge =
    invoice.payment_status === "paid"
      ? {
          label: "PAID",
          cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
        }
      : invoice.payment_status === "partial"
      ? {
          label: "PARTIAL PAID",
          cls: "bg-amber-50 text-amber-700 border-amber-200",
        }
      : {
          label: "DUE / UNPAID",
          cls: "bg-blue-50 text-[#1D4ED8] border-blue-200",
        };

  return (
    <div className="nexsolia-invoice-doc space-y-8 print:space-y-0 text-[#0F172A]">
      {/* ======================== PAGE 1: INVOICE ======================== */}
      <section className="invoice-page bg-white shadow-[0_14px_50px_rgba(0,0,0,0.28)] print:shadow-none mx-auto w-full max-w-[210mm] min-h-[297mm] px-[14mm] py-[12mm] flex flex-col justify-between box-border">
        <div>
          <Letterhead />

          {/* Title + Status Row */}
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h1 className="text-[24px] font-extrabold tracking-tight text-[#1E4E8C] leading-none">
                INVOICE
              </h1>
              <p className="text-[12px] font-semibold italic text-[#475569] mt-1">
                {invoice.solution_subtitle || "Nexsolia — Security Solution"}
              </p>
            </div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-extrabold tracking-[0.12em] uppercase border ${statusBadge.cls}`}
            >
              {statusBadge.label}
            </span>
          </div>

          {/* UPGRADED EXECUTIVE CLIENT & INVOICE META AREA */}
          <div className="grid grid-cols-12 gap-3.5 mb-5">
            {/* Left: Billed To Card */}
            <div className="col-span-7 rounded-xl border border-[#CBD5E1] bg-[#F8FBFF] p-3.5 relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#1E4E8C]" />
              <div className="pl-2">
                <div className="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-[#0877E8] mb-1">
                  Billed To
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="text-[15px] font-extrabold text-[#071D3A] leading-tight">
                    {invoice.client_name || "Client Name"}
                  </div>
                  {invoice.client_org && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#E6F0FA] text-[#1E4E8C] text-[10px] font-bold">
                      {invoice.client_org}
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-1 text-[11.5px] text-[#334155]">
                  {invoice.client_address && (
                    <div className="flex items-start gap-1.5 leading-snug">
                      <span className="text-[#0877E8] font-bold shrink-0">
                        Address:
                      </span>
                      <span>{invoice.client_address}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 pt-0.5">
                    {invoice.client_mobile && (
                      <div className="flex items-center gap-1">
                        <span className="text-[#0877E8] font-bold">Mobile:</span>
                        <span className="font-semibold text-[#0F172A]">
                          {invoice.client_mobile}
                        </span>
                      </div>
                    )}
                    {invoice.client_email && (
                      <div className="flex items-center gap-1">
                        <span className="text-[#0877E8] font-bold">Email:</span>
                        <span className="font-medium text-[#0F172A]">
                          {invoice.client_email}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Invoice Metadata & Total Card */}
            <div className="col-span-5 rounded-xl border border-[#CBD5E1] bg-white overflow-hidden flex flex-col justify-between">
              <div className="p-3 space-y-1.5 text-[11.5px]">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                  <span className="text-[#64748B] font-semibold">
                    Invoice No.
                  </span>
                  <span className="font-mono font-extrabold text-[#071D3A] text-[12px]">
                    {invoice.invoice_no}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B] font-semibold">
                    Invoice Date
                  </span>
                  <span className="font-bold text-[#0F172A]">
                    {invoice.invoice_date}
                  </span>
                </div>
              </div>
              <div className="bg-[#1E4E8C] text-white px-3.5 py-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-blue-100">
                  Grand Total
                </span>
                <span className="text-[15px] font-black tabular-nums">
                  {formatBDT(grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* ITEMIZED BILLING TABLE */}
          <div className="rounded-lg overflow-hidden border border-[#94A3B8]/60 mb-5">
            <table className="w-full border-collapse text-[11.5px]">
              <thead>
                <tr className="bg-[#1E4E8C] text-white text-left">
                  <th className="py-2 px-2.5 font-bold w-[22%] border-r border-white/15">
                    Item
                  </th>
                  <th className="py-2 px-2 font-bold w-[12%] text-center border-r border-white/15">
                    Picture
                  </th>
                  <th className="py-2 px-2.5 font-bold w-[34%] border-r border-white/15">
                    Description
                  </th>
                  <th className="py-2 px-2 font-bold w-[7%] text-center border-r border-white/15">
                    Qty
                  </th>
                  <th className="py-2 px-2.5 font-bold w-[12%] text-right border-r border-white/15">
                    Unit Price
                  </th>
                  <th className="py-2 px-2.5 font-bold w-[13%] text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => {
                  const lineTotal =
                    Number(item.qty || 0) * Number(item.unit_price || 0);
                  return (
                    <tr
                      key={item.id || idx}
                      className={
                        idx % 2 === 0
                          ? "bg-[#F8FAFC] border-t border-[#CBD5E1]"
                          : "bg-white border-t border-[#CBD5E1]"
                      }
                    >
                      <td className="py-2.5 px-2.5 font-bold text-[#0F172A] align-middle border-r border-[#CBD5E1]">
                        {item.name}
                      </td>
                      <td className="py-2 px-2 text-center align-middle border-r border-[#CBD5E1]">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-11 h-11 object-contain mx-auto rounded bg-white p-0.5 border border-slate-200"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-[#334155] leading-snug align-middle border-r border-[#CBD5E1]">
                        {item.description}
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold text-[#0F172A] align-middle tabular-nums border-r border-[#CBD5E1]">
                        {item.qty}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#0F172A] align-middle tabular-nums whitespace-nowrap border-r border-[#CBD5E1]">
                        {formatBDT(Number(item.unit_price || 0))}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-[#0F172A] align-middle tabular-nums whitespace-nowrap">
                        {formatBDT(lineTotal)}
                      </td>
                    </tr>
                  );
                })}

                {/* Subtotal */}
                <tr className="bg-white border-t border-[#94A3B8]">
                  <td
                    colSpan={5}
                    className="py-2 px-3 text-right font-semibold text-[#334155] border-r border-[#CBD5E1]"
                  >
                    Subtotal
                  </td>
                  <td className="py-2 px-2.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {formatBDT(subtotal)}
                  </td>
                </tr>

                {/* Optional Discount */}
                {discount > 0 && (
                  <tr className="bg-white border-t border-[#CBD5E1]">
                    <td
                      colSpan={5}
                      className="py-1.5 px-3 text-right font-semibold text-emerald-700 border-r border-[#CBD5E1]"
                    >
                      Discount
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                      - {formatBDT(discount)}
                    </td>
                  </tr>
                )}

                {/* Optional VAT */}
                {vatAmount > 0 && (
                  <tr className="bg-white border-t border-[#CBD5E1]">
                    <td
                      colSpan={5}
                      className="py-1.5 px-3 text-right font-semibold text-[#334155] border-r border-[#CBD5E1]"
                    >
                      VAT ({invoice.vat_percent}%)
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatBDT(vatAmount)}
                    </td>
                  </tr>
                )}

                {/* Grand Total */}
                <tr className="bg-[#EEF5FF] border-t-[1.5px] border-[#1E4E8C]">
                  <td
                    colSpan={5}
                    className="py-2.5 px-3 text-right text-[13px] font-extrabold text-[#071D3A] border-r border-[#CBD5E1]"
                  >
                    Grand Total
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-[13.5px] font-black text-[#1E4E8C] tabular-nums whitespace-nowrap">
                    {formatBDT(grandTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* WARRANTY & SERVICE COVERAGE SUMMARY */}
          {invoice.warranty_summary.length > 0 && (
            <div className="mb-4">
              <h2 className="text-[13px] font-extrabold text-[#1E4E8C] mb-2">
                Warranty &amp; Service Coverage
              </h2>
              <div className="rounded-lg overflow-hidden border border-[#94A3B8]/60">
                <table className="w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="bg-[#1E4E8C] text-white text-left">
                      <th className="py-1.5 px-2.5 font-bold w-[30%] border-r border-white/15">
                        Coverage
                      </th>
                      <th className="py-1.5 px-2.5 font-bold w-[35%] border-r border-white/15">
                        Period
                      </th>
                      <th className="py-1.5 px-2.5 font-bold w-[35%]">
                        Charge
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.warranty_summary.map((row, i) => (
                      <tr
                        key={i}
                        className={
                          i % 2 === 0
                            ? "bg-white border-t border-[#CBD5E1]"
                            : "bg-[#F8FAFC] border-t border-[#CBD5E1]"
                        }
                      >
                        <td className="py-2 px-2.5 font-bold text-[#0F172A] border-r border-[#CBD5E1]">
                          {row.coverage}
                        </td>
                        <td className="py-2 px-2.5 text-[#334155] border-r border-[#CBD5E1]">
                          {row.period}
                        </td>
                        <td className="py-2 px-2.5 text-[#334155]">
                          {row.charge}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* NOTES */}
          {invoice.notes.length > 0 && (
            <div className="mb-6">
              <div className="text-[11.5px] font-extrabold text-[#0F172A] mb-1">
                Notes
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-[#334155]">
                {invoice.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* SIGNATURES + FOOTER */}
        <div>
          <div className="grid grid-cols-2 gap-16 px-8 pt-6 pb-5 text-center">
            <div>
              <div className="border-t border-[#334155] pt-1.5 text-[11px] font-bold text-[#0F172A]">
                Customer Signature
              </div>
            </div>
            <div>
              <div className="border-t border-[#334155] pt-1.5 text-[11px] font-bold text-[#0F172A]">
                Authorized Signature
              </div>
            </div>
          </div>

          <LetterFooter />
        </div>
      </section>

      {/* ======================== PAGE 2: WARRANTY & SERVICE POLICY ======================== */}
      {invoice.include_policy_page && (
        <section className="invoice-page invoice-page-break bg-white shadow-[0_14px_50px_rgba(0,0,0,0.28)] print:shadow-none mx-auto w-full max-w-[210mm] min-h-[297mm] px-[14mm] py-[12mm] flex flex-col justify-between box-border">
          <div>
            <Letterhead />

            {/* Top Reference Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-[17px] font-extrabold text-[#1E4E8C] leading-tight">
                  {invoice.policy_heading || "Warranty & Service Policy"}
                </h2>
                <p className="text-[11.5px] italic text-[#475569] mt-0.5">
                  Applicable to Invoice No. {invoice.invoice_no}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <div className="px-3 py-1.5 rounded-lg bg-[#F8FBFF] border border-[#CBD5E1]">
                  <span className="text-[#64748B] font-semibold mr-1.5">
                    Invoice No.:
                  </span>
                  <span className="font-mono font-extrabold text-[#071D3A]">
                    {invoice.invoice_no}
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-[#F8FBFF] border border-[#CBD5E1]">
                  <span className="text-[#64748B] font-semibold mr-1.5">
                    Date:
                  </span>
                  <span className="font-bold text-[#071D3A]">
                    {invoice.invoice_date}
                  </span>
                </div>
              </div>
            </div>

            {/* Centered Policy Heading */}
            <h3 className="text-center text-[20px] font-extrabold text-[#1E4E8C] tracking-tight mb-5">
              {invoice.policy_heading || "Warranty & Service Policy"}
            </h3>

            {/* 2-Column Coverage Box */}
            <div className="grid grid-cols-2 border border-[#CBD5E1] rounded-xl overflow-hidden mb-5">
              {/* Product Warranty Coverage */}
              <div className="p-4 border-r border-[#CBD5E1] bg-white">
                <div className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#1E4E8C] mb-3 pb-1.5 border-b border-[#E2E8F0]">
                  Product Warranty Coverage
                </div>
                <ul className="list-disc pl-4 space-y-2.5 text-[11.5px] text-[#334155] leading-relaxed">
                  {invoice.product_warranty_items.map((item, idx) => (
                    <li key={idx}>
                      {item.title && (
                        <strong className="text-[#0F172A]">
                          {item.title}:{" "}
                        </strong>
                      )}
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Support & Service Warranty Plan */}
              <div className="p-4 bg-[#F8FBFF]">
                <div className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#1E4E8C] mb-3 pb-1.5 border-b border-[#E2E8F0]">
                  Support &amp; Service Warranty Plan
                </div>
                <ul className="list-disc pl-4 space-y-2.5 text-[11.5px] text-[#334155] leading-relaxed">
                  {invoice.service_warranty_items.map((item, idx) => (
                    <li key={idx}>
                      {item.title && (
                        <strong className="text-[#0F172A]">
                          {item.title}:{" "}
                        </strong>
                      )}
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Hardware Warranty Policy Numbered List */}
            <div className="border border-[#CBD5E1] rounded-xl p-5 bg-white">
              <div className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#1E4E8C] mb-3.5 pb-1.5 border-b border-[#E2E8F0]">
                Camera &amp; Hardware Warranty Policy
              </div>
              <ol className="list-decimal pl-5 space-y-3 text-[11.5px] text-[#334155] leading-relaxed">
                {invoice.hardware_policy_items.map((item, idx) => (
                  <li key={idx}>
                    {item.title && (
                      <strong className="text-[#0F172A]">{item.title}: </strong>
                    )}
                    {item.text}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* PAGE 2 SIGNATURES + FOOTER */}
          <div>
            <div className="grid grid-cols-2 gap-16 px-8 pt-10 pb-6 text-center">
              <div>
                <div className="border-t border-[#334155] pt-1.5 text-[11px] font-bold text-[#0F172A]">
                  Customer Signature
                </div>
                <div className="text-[10px] text-[#64748B] mt-0.5">
                  {invoice.customer_sig_note || "Received goods in good condition"}
                </div>
              </div>
              <div>
                <div className="border-t border-[#334155] pt-1.5 text-[11px] font-bold text-[#0F172A]">
                  Authorized Signature
                </div>
                <div className="text-[10px] text-[#64748B] mt-0.5">
                  {invoice.auth_sig_note || "Smart Home Automation — Security Solution"}
                </div>
              </div>
            </div>

            <LetterFooter />
          </div>
        </section>
      )}
    </div>
  );
}
