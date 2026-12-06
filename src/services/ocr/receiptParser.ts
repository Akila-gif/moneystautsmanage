import type { MerchantCategoryKey, ScannedLineItemDto } from '../../types/domain';

export type ReceiptCategoryLabel =
  | 'Groceries & Essentials'
  | 'Dining & Cafes'
  | 'Household Supplies'
  | 'Transport & Fuel';

export interface ParsedReceiptData {
  merchant: string;
  billDate: string;
  invoiceRef: string;
  categoryLabel: ReceiptCategoryLabel;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
  items: ScannedLineItemDto[];
  detectedTotalLkr: number | null;
}

const KNOWN_MERCHANTS: Array<{ pattern: RegExp; displayName: string; category: ReceiptCategoryLabel }> = [
  { pattern: /keells/i, displayName: 'Keells Super', category: 'Groceries & Essentials' },
  { pattern: /cargills|food\s*city/i, displayName: 'Cargills Food City', category: 'Groceries & Essentials' },
  { pattern: /arpico/i, displayName: 'Arpico Supercentre', category: 'Groceries & Essentials' },
  { pattern: /glomark/i, displayName: 'Softlogic Glomark', category: 'Groceries & Essentials' },
  { pattern: /spar\b/i, displayName: 'SPAR Supermarket', category: 'Groceries & Essentials' },
  { pattern: /laugfs/i, displayName: 'Laugfs Supermarket', category: 'Groceries & Essentials' },
  { pattern: /starbucks|barista|coffee|cafe|java|bakery|pizza|kfc|mcdonald|burger|restaurant|hotel/i, displayName: '', category: 'Dining & Cafes' },
  { pattern: /uber|pickme|ceypetco|lanka\s*ioc|ioc|fuel|petrol|filling\s*station/i, displayName: '', category: 'Transport & Fuel' },
  { pattern: /dialog|slt|mobitel|ceb|water\s*board|leco|pharmacy|healthguard/i, displayName: '', category: 'Household Supplies' },
];

const IGNORE_ITEM_PATTERNS = [
  /\b(sub\s*total|subtotal|net\s*total|grand\s*total|total|balance|change|cash|card|visa|mastercard|amex|vat|sscl|tax|discount|savings|tendered|paid|due|rounding|qty|amount|price|items?)\b/i,
  /^[-=_*.#\s]+$/,
  /thank\s*you|welcome|tel:|hotline|www\.|http|vat\s*reg/i,
];

function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/,/g, '');
  if (!cleaned) return null;
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0 || num > 100_000_000) return null;
  return Math.round(num * 100) / 100;
}

function detectCategory(text: string): { label: ReceiptCategoryLabel; key: Exclude<MerchantCategoryKey, 'All'> } {
  for (const entry of KNOWN_MERCHANTS) {
    if (entry.pattern.test(text)) {
      const key: Exclude<MerchantCategoryKey, 'All'> =
        entry.category === 'Dining & Cafes'
          ? 'Food'
          : entry.category === 'Transport & Fuel'
          ? 'Transport'
          : 'Groceries';
      return { label: entry.category, key };
    }
  }
  return { label: 'Groceries & Essentials', key: 'Groceries' };
}

function extractMerchant(lines: string[], fullText: string): string {
  for (const entry of KNOWN_MERCHANTS) {
    if (entry.displayName && entry.pattern.test(fullText)) {
      // Check if second line mentions a branch/location
      const branchLine = lines.slice(0, 4).find((l) => /colombo|crescat|kandy|galle|nugegoda|maharagama|dehiwala|nawala|rajagiriya|boulevard/i.test(l));
      return branchLine ? `${entry.displayName} — ${branchLine.replace(/[^A-Za-z0-9\s-]/g, '').trim()}` : entry.displayName;
    }
  }

  for (const line of lines.slice(0, 5)) {
    const clean = line.replace(/[^A-Za-z0-9\s&'.-]/g, '').trim();
    if (clean.length >= 3 && !/^(tax\s*invoice|receipt|bill|date|tel|vat|welcome)/i.test(clean) && !/^\d+$/.test(clean)) {
      return clean.slice(0, 48);
    }
  }

  return 'Scanned Merchant Receipt';
}

function extractDate(fullText: string): string {
  const patterns = [
    /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?:\s*[AP]M)?)?)\b/i,
    /\b(\d{4}[/-]\d{1,2}[/-]\d{1,2}(?:\s+\d{1,2}:\d{2})?)\b/i,
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4}(?:\s*[•,-]?\s*\d{1,2}:\d{2}\s*(?:AM|PM)?)?)\b/i,
  ];
  for (const regex of patterns) {
    const match = fullText.match(regex);
    if (match?.[1]) return match[1].trim();
  }
  const now = new Date();
  return now.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractInvoiceRef(fullText: string): string {
  const patterns = [
    /(?:INV|INVOICE|BILL|RECEIPT|REF|TXN)[\s#No.:-]*([A-Z0-9-]{4,20})/i,
    /#\s*([A-Z0-9-]{4,16})/i,
  ];
  for (const regex of patterns) {
    const match = fullText.match(regex);
    if (match?.[1] && /\d/.test(match[1])) {
      return match[1].toUpperCase();
    }
  }
  return `BILL-${String(Date.now()).slice(-6)}`;
}

function extractTotal(lines: string[]): number | null {
  // Scan bottom-up for explicit TOTAL / NET TOTAL / GRAND TOTAL / AMOUNT DUE lines
  const totalRegex = /(?:grand\s*total|net\s*total|total\s*payable|amount\s*due|total\s*lkr|total\s*rs|\btotal\b)/i;
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (totalRegex.test(line) && !/sub\s*total|subtotal/i.test(line)) {
      const amounts = line.match(/(?:LKR|Rs\.?)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})|\d+\.\d{2})/gi);
      if (amounts && amounts.length > 0) {
        const parsed = parseAmount(amounts[amounts.length - 1]);
        if (parsed !== null) return parsed;
      }
    }
  }
  return null;
}

function extractLineItems(lines: string[]): ScannedLineItemDto[] {
  const items: ScannedLineItemDto[] = [];
  // Matches: "2x Organic Milk 1,250.00" or "Bread Loaf 450.00"
  const itemRegex = /^(?:(\d+)\s*[xX*]\s+)?(.+?)\s+(?:LKR|Rs\.?)?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})\s*$/;

  lines.forEach((rawLine, idx) => {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (line.length < 5) return;
    if (IGNORE_ITEM_PATTERNS.some((p) => p.test(line))) return;

    const match = line.match(itemRegex);
    if (!match) return;

    const qty = match[1] ? Math.max(1, Math.min(99, Number.parseInt(match[1], 10))) : 1;
    const description = match[2].replace(/^[\d.\-*•\s]+/, '').trim();
    const priceLkr = parseAmount(match[3]);

    if (description.length >= 2 && priceLkr !== null && priceLkr > 0) {
      items.push({
        id: `ocr-li-${Date.now()}-${idx}`,
        description: description.slice(0, 64),
        qty,
        priceLkr,
      });
    }
  });

  return items;
}

/**
 * Pure client-side parser turning raw Tesseract OCR text into structured bill data.
 */
export function parseReceiptText(rawText: string): ParsedReceiptData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const fullText = lines.join('\n');
  const merchant = extractMerchant(lines, fullText);
  const billDate = extractDate(fullText);
  const invoiceRef = extractInvoiceRef(fullText);
  const { label: categoryLabel, key: categoryKey } = detectCategory(fullText);
  const items = extractLineItems(lines);
  const detectedTotalLkr = extractTotal(lines);

  // If no individual item lines matched cleanly but a total was found, create one editable summary item
  const finalItems: ScannedLineItemDto[] =
    items.length > 0
      ? items
      : detectedTotalLkr !== null
      ? [
          {
            id: `ocr-li-${Date.now()}-0`,
            description: `${merchant} Purchase`,
            qty: 1,
            priceLkr: detectedTotalLkr,
          },
        ]
      : [];

  return {
    merchant,
    billDate,
    invoiceRef,
    categoryLabel,
    categoryKey,
    items: finalItems,
    detectedTotalLkr,
  };
}
