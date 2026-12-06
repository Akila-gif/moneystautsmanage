import { CategoryType, ParsedBankNotification } from '../types/finance';

export interface DeviceNotificationCapabilities {
  deviceName: string;
  isIOS: boolean;
  isAndroid: boolean;
  isStandalonePWA: boolean;
  webNotificationSupported: boolean;
  permissionStatus: NotificationPermission | 'unsupported';
  iosShortcutWebhookUrl: string;
}

export function detectDeviceCapabilities(): DeviceNotificationCapabilities {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isStandalonePWA =
    typeof window !== 'undefined' &&
    ((window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches);

  const webNotificationSupported = typeof window !== 'undefined' && 'Notification' in window;
  const permissionStatus = webNotificationSupported ? Notification.permission : 'unsupported';

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const iosShortcutWebhookUrl = `${origin}/?alert=Card%20*4821%20charged%20USD%2068.00%20at%20APPLE%20PARK%20CAFE%20on%2007-Nov-2026`;

  let deviceName = 'Desktop Browser (Windows / macOS)';
  if (isIOS) deviceName = isStandalonePWA ? 'iPhone Home Screen Web App (PWA)' : 'iPhone Safari Browser (iOS)';
  else if (isAndroid) deviceName = 'Android Mobile Browser';

  return {
    deviceName,
    isIOS,
    isAndroid,
    isStandalonePWA,
    webNotificationSupported,
    permissionStatus,
    iosShortcutWebhookUrl,
  };
}

export function parseBankNotificationText(
  rawText: string,
  source = 'Bank Credit Card Alert',
  id = 'notif-' + Date.now(),
  receivedAt = new Date().toISOString()
): ParsedBankNotification {
  const clean = rawText.trim();

  // 1. Extract Currency & Amount (supports USD 45.00, $45.00, LKR 4,500.00, Rs. 2500, EUR 80)
  const amountRegex = /(?:(USD|LKR|RS\.?|EUR|GBP|INR|\$|€|£)\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i;
  const currencyMatch = clean.match(/\b(USD|LKR|EUR|GBP|INR)\b|\$|€|£|Rs\.?/i);
  let currency = 'USD';
  if (currencyMatch) {
    const token = currencyMatch[0].toUpperCase();
    if (token === '$' || token === 'USD') currency = 'USD';
    else if (token.startsWith('RS') || token === 'LKR') currency = 'LKR';
    else if (token === '€' || token === 'EUR') currency = 'EUR';
    else if (token === '£' || token === 'GBP') currency = 'GBP';
    else currency = token;
  }

  let amount = 0;
  const amtExplicit = clean.match(
    /(?:USD|LKR|RS\.?|EUR|GBP|INR|\$|€|£)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i
  );
  if (amtExplicit && amtExplicit[1]) {
    amount = parseFloat(amtExplicit[1].replace(/,/g, ''));
  } else {
    const fallbackAmt = clean.match(/(?:for|charged|spent|amount|paid)\s+(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i);
    if (fallbackAmt && fallbackAmt[1]) {
      amount = parseFloat(fallbackAmt[1].replace(/,/g, ''));
    } else {
      const generic = clean.match(amountRegex);
      if (generic && generic[2]) amount = parseFloat(generic[2].replace(/,/g, ''));
    }
  }
  if (!amount || isNaN(amount)) amount = 24.5;

  // 2. Extract Place / Merchant (after "at " or "to " or "merchant ")
  let merchantPlace = 'Unknown Merchant';
  const placeMatch = clean.match(/\b(?:at|to|merchant|from)\s+([A-Za-z0-9 &.'-]+?)(?:\s+on\b|\s+dated\b|\s+ref\b|\.|,|$)/i);
  if (placeMatch && placeMatch[1]) {
    merchantPlace = placeMatch[1]
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  // 3. Extract Date & Time (after "on " or standard date pattern)
  let transactionDate = new Date(receivedAt).toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateMatch = clean.match(/\bon\s+([0-9A-Za-z:/\-\s,]+?)(?:\.|Ref|Avail|Bal|$)/i);
  if (dateMatch && dateMatch[1] && dateMatch[1].trim().length >= 5) {
    transactionDate = dateMatch[1].trim();
  }

  // 4. Extract Card Last 4 Digits
  let cardLast4 = '4821';
  const cardMatch = clean.match(/(?:ending|card|xx|\*)\s*(\d{4})\b/i);
  if (cardMatch && cardMatch[1]) {
    cardLast4 = cardMatch[1];
  }

  // 5. Infer Category & Transaction Type
  const lower = (clean + ' ' + merchantPlace).toLowerCase();
  const isIncome = /\b(credited|received|deposit|salary|refund)\b/i.test(lower);
  let inferredCategory: CategoryType = 'Retail';

  if (/(starbucks|coffee|cafe|whole foods|restaurant|dining|pizza|burger|food|uber eats|keells)/i.test(lower)) {
    inferredCategory = 'Dining';
  } else if (/(shell|fuel|gas|uber|lyft|transit|train|airline|flight|chargepoint|ev|parking)/i.test(lower)) {
    inferredCategory = 'Transit';
  } else if (/(rent|lease|apartment|mortgage|property|hoa)/i.test(lower)) {
    inferredCategory = 'Residence';
  } else if (/(electric|water|fiber|internet|icloud|telecom|utility|aws)/i.test(lower)) {
    inferredCategory = 'Utilities';
  } else if (/(salary|payroll|dividend|retainer|deposit)/i.test(lower)) {
    inferredCategory = 'Payroll';
  }

  return {
    id,
    rawText: clean,
    source,
    receivedAt,
    amount,
    currency,
    merchantPlace,
    transactionDate,
    cardLast4,
    inferredCategory,
    type: isIncome ? 'income' : 'expense',
  };
}

export async function requestAndSendDeviceNotification(title: string, body: string): Promise<{
  ok: boolean;
  message: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      message:
        'On iPhone iOS, to enable native lock-screen Web Notifications, tap Share -> "Add to Home Screen" first (iOS 16.4+ rule). Meanwhile, our in-app Live Notification Bridge & URL listener works directly inside Safari!',
    };
  }

  try {
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
    }
    if (perm === 'granted') {
      new Notification(title, { body });
      return { ok: true, message: 'Native OS Notification dispatched to your device!' };
    }
    return {
      ok: false,
      message: `Notification permission status is "${perm}". Using in-app live notification banner instead.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Browser notification restricted (${String(err)}). Using in-app live notification stream.`,
    };
  }
}
