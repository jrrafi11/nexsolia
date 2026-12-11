const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  if (n === 0) return "";
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(" ");
}

/**
 * Converts a BDT amount into formal English words suitable for official ERP invoices & quotations.
 * Supports up to 999,999,999 (Billions / Crores).
 * Example: 15500 -> "Taka Fifteen Thousand Five Hundred Only"
 */
export function bdtAmountInWords(amount: number): string {
  const num = Math.round(Math.max(0, Number(amount) || 0));
  if (num === 0) return "Taka Zero Only";

  const billions = Math.floor(num / 1_000_000_000);
  const millions = Math.floor((num % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((num % 1_000_000) / 1_000);
  const hundreds = num % 1_000;

  const parts: string[] = [];
  if (billions > 0) parts.push(`${threeDigitsToWords(billions)} Billion`);
  if (millions > 0) parts.push(`${threeDigitsToWords(millions)} Million`);
  if (thousands > 0) parts.push(`${threeDigitsToWords(thousands)} Thousand`);
  if (hundreds > 0) parts.push(threeDigitsToWords(hundreds));

  return `Taka ${parts.join(" ")} Only`;
}
