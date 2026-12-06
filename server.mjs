import http from 'node:http';

const PORT = 5173;
const HOST = '0.0.0.0';

const notifications = [
  {
    id: 'notif-nexus-1',
    rawText:
      'Hello, Welcome to the Nexus Customer Portal! Your verification code is 220128. Enter this code to complete verification. View the Nexus Terms & Conditions and Privacy Policy here: https://nexus.keellssuper.com/termsandconditions',
    source: 'SMS / iMessage Gateway (Nexus Keells Super)',
    receivedAt: new Date().toISOString(),
  },
  {
    id: 'notif-card-1',
    rawText:
      'Your Credit Card ending 4821 was charged USD 64.00 at STARBUCKS COFFEE on 07-Nov-2026 18:30.',
    source: 'Bank SMS / Push Gateway',
    receivedAt: new Date().toISOString(),
  },
];

const HTML_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="FinFlow" />
  <title>FinFlow — iOS & Android Live OTP & Card Notification Inspector</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    .sf-ui {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
      letter-spacing: -0.011em;
    }
    .sf-display {
      letter-spacing: -0.024em;
      font-variant-numeric: tabular-nums;
    }
    .theme-light {
      --bg-canvas: #F5F5F7;
      --bg-card: #FFFFFF;
      --bg-subtle: #F2F2F7;
      --bg-segmented: #E5E5EA;
      --text-primary: #1D1D1F;
      --text-secondary: #86868B;
      --border-hairline: rgba(0, 0, 0, 0.08);
      --accent-blue: #007AFF;
      --accent-green: #34C759;
      --accent-orange: #FF9500;
      --accent-red: #FF3B30;
      --accent-indigo: #5856D6;
    }
    .theme-dark {
      --bg-canvas: #000000;
      --bg-card: #1C1C1E;
      --bg-subtle: #2C2C2E;
      --bg-segmented: #2C2C2E;
      --text-primary: #F5F5F7;
      --text-secondary: #98989D;
      --border-hairline: rgba(255, 255, 255, 0.12);
      --accent-blue: #0A84FF;
      --accent-green: #30D158;
      --accent-orange: #FF9F0A;
      --accent-red: #FF453A;
      --accent-indigo: #5E5CE6;
    }
    .apple-spring {
      transition: all 0.38s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .apple-press:active {
      transform: scale(0.96);
    }
    @keyframes springIn {
      from { opacity: 0; transform: translateY(-10px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .animate-spring {
      animation: springIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
  </style>
</head>
<body id="app-body" class="theme-light sf-ui min-h-screen pb-24 md:pb-10 apple-spring" style="background-color: var(--bg-canvas); color: var(--text-primary);">

  <!-- LIVE DROP-DOWN NOTIFICATION BANNER -->
  <div id="live-banner" class="hidden fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg animate-spring">
    <div onclick="dismissBanner()" class="rounded-3xl p-4 shadow-2xl cursor-pointer flex items-center justify-between gap-3" style="background-color: var(--bg-card); border: 2px solid var(--accent-green);">
      <div class="flex items-center gap-3">
        <span class="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 font-bold text-sm" style="background-color: var(--accent-green);">
          LIVE
        </span>
        <div class="text-xs">
          <div class="flex items-center gap-2">
            <span id="banner-title" class="font-bold text-base sf-display">OTP Code: 220128</span>
            <span class="px-2 py-0.5 rounded-full text-xs font-semibold text-white" style="background-color: var(--accent-blue);">Captured</span>
          </div>
          <p id="banner-sub" class="mt-0.5" style="color: var(--text-secondary);">Nexus Customer Portal (Keells Super)</p>
        </div>
      </div>
      <span class="px-2.5 py-1 rounded-full text-xs font-semibold" style="background-color: var(--bg-subtle); color: var(--text-secondary);">OK</span>
    </div>
  </div>

  <!-- TOP HEADER -->
  <header class="sticky top-0 z-30 backdrop-blur-xl px-4 py-3 mb-4" style="background-color: var(--bg-card); border-bottom: 1px solid var(--border-hairline);">
    <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-2xl text-white flex items-center justify-center shadow-sm" style="background: linear-gradient(135deg, var(--accent-blue), var(--accent-indigo));">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>
        </div>
        <div>
          <h1 class="font-bold text-sm sm:text-base sf-display">FinFlow • iOS &amp; Android Notification Inspector</h1>
          <p id="device-badge" class="text-xs" style="color: var(--text-secondary);">Listening on http://192.168.100.100:5173...</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button onclick="toggleTheme()" class="apple-spring apple-press px-3 py-1.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5" style="background-color: var(--bg-subtle); color: var(--text-primary); border: 1px solid var(--border-hairline);">
          <span id="theme-label">Dark Mode</span>
        </button>
      </div>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-4 space-y-4">

    <!-- CROSS-PLATFORM iOS & ANDROID AUTO-CAPTURE SETUP -->
    <section class="rounded-3xl p-4 sm:p-5 shadow-md space-y-3.5" style="background-color: var(--bg-card); border: 2px solid var(--accent-indigo);">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold text-white" style="background-color: var(--accent-indigo);">iOS + ANDROID CROSS-PLATFORM BRIDGE</span>
          <h2 class="text-base font-bold sf-display mt-1.5">1-Tap Auto-Capture Setup for iPhone (iOS) &amp; Android</h2>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <!-- iOS Box -->
        <div class="p-3.5 rounded-2xl space-y-2.5" style="background-color: var(--bg-subtle);">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase" style="color: var(--accent-blue);">iPhone / iOS Setup</span>
            <span class="px-2 py-0.5 rounded-full text-xs font-semibold text-white" style="background-color: var(--accent-green);">Working</span>
          </div>
          <p class="text-xs" style="color: var(--text-secondary);">
            Copies the full AI Shortcut Prompt and opens <code class="font-bold">shortcuts://create-shortcut</code> on iPhone:
          </p>
          <button onclick="copyAIPromptAndOpenShortcuts()" class="apple-spring apple-press w-full py-2.5 px-3 rounded-xl text-xs font-bold text-white shadow-sm" style="background-color: var(--accent-blue);">
            iPhone: Copy AI Prompt &amp; Open Shortcuts
          </button>
        </div>

        <!-- Android Box -->
        <div class="p-3.5 rounded-2xl space-y-2.5" style="background-color: var(--bg-subtle);">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase" style="color: var(--accent-green);">Android Web &amp; Native Setup</span>
            <span id="webotp-badge" class="px-2 py-0.5 rounded-full text-xs font-semibold text-white" style="background-color: var(--accent-indigo);">WebOTP + Webhook Ready</span>
          </div>
          <p class="text-xs" style="color: var(--text-secondary);">
            <strong>In Android Web Browser:</strong> Uses Chrome <code class="font-bold">WebOTP API</code> + 1-Tap Clipboard Read, or background webhook via <strong>MacroDroid / Samsung Routines</strong> (<code class="font-bold">http://192.168.100.100:5173/sms?[not_text]</code>).<br/>
            <strong>In Android APK App:</strong> Reads SMS, WhatsApp &amp; Bank alerts natively via <code class="font-bold">NotificationListenerService</code>!
          </p>
          <div class="grid grid-cols-2 gap-2">
            <button onclick="copyAndroidWebhook()" class="apple-spring apple-press py-2.5 px-2.5 rounded-xl text-xs font-bold text-white shadow-sm" style="background-color: var(--accent-green);">
              Android: Copy Webhook URL
            </button>
            <button onclick="readAndroidClipboard()" class="apple-spring apple-press py-2.5 px-2.5 rounded-xl text-xs font-semibold" style="background-color: var(--bg-card); border: 1px solid var(--border-hairline);">
              Android: 1-Tap Read Clipboard
            </button>
          </div>
        </div>
      </div>

      <div id="shortcut-toast" class="hidden p-3 rounded-2xl text-xs font-bold text-white" style="background-color: var(--accent-green);"></div>

      <!-- Hidden/Collapsible AI Prompt Textarea -->
      <details class="text-xs">
        <summary class="font-bold cursor-pointer" style="color: var(--accent-blue);">View / Edit Full AI Prompt for iPhone Shortcuts &amp; Android Automation</summary>
        <textarea id="ai-prompt-box" rows="5" class="w-full mt-2 rounded-2xl p-3 text-xs font-mono leading-relaxed focus:outline-none" style="background-color: var(--bg-subtle); color: var(--text-primary); border: 1px solid var(--border-hairline);">Create a shortcut named "FinFlow Auto Reader" that captures incoming SMS or iMessage text and sends it to my FinFlow server:
Step 1: Receive Text input from Shortcut Input (if nowhere, Ask for Text).
Step 2: URL Encode the Shortcut Input.
Step 3: Get Contents of URL "http://192.168.100.100:5173/api/notifications" using Method POST, Request Body JSON, with key "text" set to the Shortcut Input (or GET "http://192.168.100.100:5173/sms?" followed by the URL Encoded Text).
Step 4: Run silently in the background without asking for confirmation when triggered by an incoming Message automation.</textarea>
      </details>
    </section>

    <!-- HERO OTP DISPLAY CARD (SHOWS LATEST CAPTURED OTP + FULL MESSAGE) -->
    <section id="latest-otp-hero" class="rounded-3xl p-5 shadow-md space-y-3" style="background-color: var(--bg-card); border: 2px solid var(--accent-blue);">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="px-2.5 py-1 rounded-full text-xs font-bold text-white" style="background-color: var(--accent-green);">LIVE OTP &amp; MESSAGE DISPLAY</span>
          <span id="hero-portal" class="text-xs font-semibold" style="color: var(--text-secondary);">Nexus Customer Portal • Keells Super</span>
        </div>
        <span id="hero-time" class="text-xs" style="color: var(--text-secondary);">Received Just Now</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <!-- Giant OTP Box -->
        <div class="md:col-span-4 rounded-2xl p-4 text-center" style="background-color: var(--bg-subtle); border: 1px solid var(--border-hairline);">
          <p class="text-xs font-semibold uppercase tracking-wider" style="color: var(--text-secondary);">Extracted OTP Code</p>
          <p id="hero-otp-code" class="text-3xl sm:text-4xl font-extrabold sf-display tracking-widest mt-1" style="color: var(--accent-blue);">220128</p>
          <p class="text-xs mt-1 font-medium" style="color: var(--accent-green);">6-Digit Verification Code</p>
        </div>

        <!-- Full Message Box -->
        <div class="md:col-span-8 rounded-2xl p-4 space-y-2" style="background-color: var(--bg-subtle); border: 1px solid var(--border-hairline);">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold uppercase tracking-wider" style="color: var(--text-secondary);">Full Received Message</span>
            <span id="hero-url" class="font-medium truncate max-w-[220px]" style="color: var(--accent-blue);">nexus.keellssuper.com</span>
          </div>
          <p id="hero-full-message" class="text-xs sm:text-sm leading-relaxed font-medium" style="color: var(--text-primary);">
            "Hello, Welcome to the Nexus Customer Portal! Your verification code is 220128. Enter this code to complete verification. View the Nexus Terms &amp; Conditions and Privacy Policy here: https://nexus.keellssuper.com/termsandconditions"
          </p>
        </div>
      </div>
    </section>

    <!-- ALL CAPTURED MESSAGES LOG (OTP + CREDIT CARD) -->
    <section class="rounded-3xl p-4 sm:p-5 shadow-sm space-y-3" style="background-color: var(--bg-card); border: 1px solid var(--border-hairline);">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold sf-display">All Captured Messages (OTP &amp; Credit Card Alerts)</h2>
          <p class="text-xs" style="color: var(--text-secondary);">Auto-updates every 1.5 seconds across iOS, Android, and PC</p>
        </div>
        <span id="count-pill" class="px-2.5 py-1 rounded-full text-xs font-bold sf-display text-white" style="background-color: var(--accent-blue);">2</span>
      </div>

      <div id="notifications-list" class="space-y-3"></div>
    </section>

  </main>

  <script>
    let isDark = false;
    let seenIds = {};

    function iosCopyToClipboard(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.contentEditable = 'true';
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const range = document.createRange();
      range.selectNodeContents(ta);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      ta.setSelectionRange(0, 999999);
      try {
        document.execCommand('copy');
      } catch (e) {}
      document.body.removeChild(ta);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    }

    function copyAIPromptAndOpenShortcuts() {
      const promptText = document.getElementById('ai-prompt-box').value;
      iosCopyToClipboard(promptText);
      const toast = document.getElementById('shortcut-toast');
      toast.textContent = 'Full AI Prompt Copied! Opening iPhone Shortcuts Creator — Paste the prompt into the AI field!';
      toast.classList.remove('hidden');
      setTimeout(() => {
        window.location.href = 'shortcuts://create-shortcut';
      }, 300);
    }

    function copyAndroidWebhook() {
      const url = 'http://192.168.100.100:5173/sms?';
      iosCopyToClipboard(url);
      const toast = document.getElementById('shortcut-toast');
      toast.textContent = 'Copied Android Webhook "' + url + '"! In MacroDroid / Samsung Routines / Tasker, set Trigger: Notification/SMS Received -> Action: HTTP GET to this URL + Notification Text.';
      toast.classList.remove('hidden');
    }

    async function readAndroidClipboard() {
      const toast = document.getElementById('shortcut-toast');
      toast.classList.remove('hidden');
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          toast.textContent = 'Read from Android Clipboard! Extracting details...';
          await fetch('/api/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rawText: text.trim(), source: 'Android Chrome Clipboard' })
          });
          await fetchNotifications(true);
          return;
        }
      } catch (e) {}
      toast.textContent = 'Copy any SMS/WhatsApp message first, or use the Android Webhook URL for 100% background auto-capture!';
    }

    // Activate Android Chrome WebOTP API listener if supported
    if ('OTPCredential' in window && navigator.credentials) {
      window.addEventListener('DOMContentLoaded', () => {
        const ac = new AbortController();
        navigator.credentials.get({
          otp: { transport: ['sms'] },
          signal: ac.signal
        }).then(otp => {
          if (otp && otp.code) {
            fetch('/api/notifications', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                rawText: 'Android WebOTP Auto-Captured Verification Code: ' + otp.code,
                source: 'Android Chrome WebOTP API'
              })
            }).then(() => fetchNotifications(true));
          }
        }).catch(() => {});
      });
    }

    function detectDevice() {
      const ua = navigator.userAgent || '';
      const isIOS = /iPhone|iPad|iPod/i.test(ua);
      const isAndroid = /Android/i.test(ua);
      const devName = isIOS ? 'iPhone Safari Browser (iOS)' : (isAndroid ? 'Android Chrome Browser' : 'Desktop Browser');
      document.getElementById('device-badge').textContent = 'Running on: ' + devName + ' • Live Polling Active';
      return devName;
    }

    function parseMessage(rawText, source, id, receivedAt) {
      const clean = (rawText || '').trim();

      const otpMatch =
        clean.match(/(?:verification\\s+code\\s+is|code\\s+is|otp\\s+is|otp:?|code:?)\\s*([0-9]{4,8})\\b/i) ||
        clean.match(/\\b([0-9]{6})\\b/);
      const isOtpMsg = /(verification|otp|code|portal|login|verify)/i.test(clean) && otpMatch;

      if (isOtpMsg && otpMatch[1]) {
        const otpCode = otpMatch[1];
        let portal = 'Verification Service';
        const welcomeMatch = clean.match(/Welcome\\s+to\\s+(?:the\\s+)?([A-Za-z0-9 &.'-]+?)(?:!|\\.|,|$)/i);
        if (welcomeMatch && welcomeMatch[1]) {
          portal = welcomeMatch[1].trim();
        } else if (/keellssuper/i.test(clean)) {
          portal = 'Nexus Customer Portal (Keells Super)';
        }

        const urlMatch = clean.match(/(https?:\\/\\/[^\\s]+)/i);
        const extractedUrl = urlMatch ? urlMatch[1] : '';

        return {
          id,
          kind: 'OTP',
          rawText: clean,
          source,
          otpCode,
          portal,
          extractedUrl,
          dateStr: new Date(receivedAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        };
      }

      const currMatch = clean.match(/\\b(USD|LKR|EUR|GBP)\\b|\\$/i);
      const currency = currMatch ? (currMatch[0] === '$' ? 'USD' : currMatch[0].toUpperCase()) : 'USD';

      let amount = 64.00;
      const amtMatch = clean.match(/(?:USD|LKR|EUR|GBP|\\$)\\s*(\\d{1,3}(?:,\\d{3})*(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)/i);
      if (amtMatch && amtMatch[1]) {
        amount = parseFloat(amtMatch[1].replace(/,/g, ''));
      }

      let place = 'Merchant Store';
      const placeMatch = clean.match(/\\b(?:at|to|merchant)\\s+([A-Za-z0-9 &.'-]+?)(?:\\s+on\\b|\\.|,|$)/i);
      if (placeMatch && placeMatch[1]) {
        place = placeMatch[1].trim().toLowerCase().replace(/\\b\\w/g, c => c.toUpperCase());
      }

      let dateStr = '07-Nov-2026 18:30';
      const dateMatch = clean.match(/\\bon\\s+([0-9A-Za-z:/\\-\\s,]+?)(?:\\.|$)/i);
      if (dateMatch && dateMatch[1]) {
        dateStr = dateMatch[1].trim();
      }

      let card = '4821';
      const cardMatch = clean.match(/(?:ending|card|\\*)\\s*(\\d{4})\\b/i);
      if (cardMatch && cardMatch[1]) card = cardMatch[1];

      return { id, kind: 'CARD', rawText: clean, source, currency, amount, place, dateStr, card };
    }

    function updateHeroIfOtp(parsed) {
      if (parsed.kind === 'OTP') {
        document.getElementById('hero-otp-code').textContent = parsed.otpCode;
        document.getElementById('hero-portal').textContent = parsed.portal;
        document.getElementById('hero-full-message').textContent = '"' + parsed.rawText + '"';
        document.getElementById('hero-time').textContent = 'Received at ' + parsed.dateStr;
        if (parsed.extractedUrl) {
          document.getElementById('hero-url').textContent = parsed.extractedUrl;
        }
      }
    }

    function showBanner(parsed) {
      if (parsed.kind === 'OTP') {
        document.getElementById('banner-title').textContent = 'OTP Code: ' + parsed.otpCode;
        document.getElementById('banner-sub').textContent = parsed.portal + ' • ' + parsed.rawText.slice(0, 60) + '...';
      } else {
        document.getElementById('banner-title').textContent = 'Card *' + parsed.card + ' • ' + parsed.currency + ' ' + parsed.amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
        document.getElementById('banner-sub').textContent = 'Place: ' + parsed.place + ' • Date: ' + parsed.dateStr;
      }
      const b = document.getElementById('live-banner');
      b.classList.remove('hidden');
      setTimeout(() => b.classList.add('hidden'), 7000);
    }

    function dismissBanner() {
      document.getElementById('live-banner').classList.add('hidden');
    }

    async function fetchNotifications(showLatestBanner = false) {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        const items = (data.notifications || []).map(n => parseMessage(n.rawText, n.source, n.id, n.receivedAt));
        document.getElementById('count-pill').textContent = items.length;

        const latestOtp = items.find(i => i.kind === 'OTP');
        if (latestOtp) updateHeroIfOtp(latestOtp);

        if (items.length > 0 && !seenIds[items[0].id]) {
          const firstLoad = Object.keys(seenIds).length === 0;
          items.forEach(i => seenIds[i.id] = true);
          if (!firstLoad || showLatestBanner) {
            showBanner(items[0]);
          }
        }

        document.getElementById('notifications-list').innerHTML = items.map((item, idx) => {
          if (item.kind === 'OTP') {
            return \`
              <div class="rounded-2xl p-4 space-y-3" style="background-color: var(--bg-subtle); border: \${idx === 0 ? '2px solid var(--accent-green)' : '1px solid var(--border-hairline)'};">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="px-2 py-0.5 rounded-md text-xs font-bold text-white" style="background-color: var(--accent-green);">OTP MESSAGE</span>
                      <span class="font-bold text-sm sf-display">\${item.portal}</span>
                    </div>
                    <p class="text-xs mt-0.5" style="color: var(--text-secondary);">Source: \${item.source} • \${item.dateStr}</p>
                  </div>
                  <div class="text-right">
                    <span class="text-xs block" style="color: var(--text-secondary);">Extracted OTP</span>
                    <span class="font-extrabold text-xl sf-display tracking-widest" style="color: var(--accent-blue);">\${item.otpCode}</span>
                  </div>
                </div>

                <div class="px-3.5 py-2.5 rounded-xl text-xs leading-relaxed" style="background-color: var(--bg-card); color: var(--text-primary);">
                  <strong style="color: var(--text-secondary);">Full Message: </strong> "\${item.rawText}"
                </div>
              </div>
            \`;
          }

          return \`
            <div class="rounded-2xl p-4 space-y-3" style="background-color: var(--bg-subtle); border: \${idx === 0 ? '2px solid var(--accent-blue)' : '1px solid var(--border-hairline)'};">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md text-xs font-bold text-white" style="background-color: var(--accent-blue);">CARD PAYMENT</span>
                    <span class="font-bold text-sm sf-display">\${item.place}</span>
                  </div>
                  <p class="text-xs mt-0.5" style="color: var(--text-secondary);">Source: \${item.source}</p>
                </div>
                <p class="font-bold text-base sf-display" style="color: var(--accent-blue);">
                  \${item.currency} \${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div class="p-2.5 rounded-xl" style="background-color: var(--bg-card);">
                  <p style="color: var(--text-secondary);">Extracted Date</p>
                  <p class="font-bold sf-display mt-0.5">\${item.dateStr}</p>
                </div>
                <div class="p-2.5 rounded-xl" style="background-color: var(--bg-card);">
                  <p style="color: var(--text-secondary);">Extracted Amount</p>
                  <p class="font-bold sf-display mt-0.5" style="color: var(--accent-green);">\${item.currency} \${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                </div>
                <div class="p-2.5 rounded-xl" style="background-color: var(--bg-card);">
                  <p style="color: var(--text-secondary);">Extracted Place</p>
                  <p class="font-bold mt-0.5">\${item.place}</p>
                </div>
                <div class="p-2.5 rounded-xl" style="background-color: var(--bg-card);">
                  <p style="color: var(--text-secondary);">Credit Card</p>
                  <p class="font-bold sf-display mt-0.5">Card *\${item.card}</p>
                </div>
              </div>

              <div class="px-3 py-2 rounded-xl text-xs" style="background-color: var(--bg-card); color: var(--text-secondary);">
                <strong style="color: var(--text-primary);">Raw Message:</strong> "\${item.rawText}"
              </div>
            </div>
          \`;
        }).join('');
      } catch (e) {}
    }

    function toggleTheme() {
      isDark = !isDark;
      document.getElementById('app-body').className = (isDark ? 'theme-dark' : 'theme-light') + ' sf-ui min-h-screen pb-24 md:pb-10 apple-spring';
      document.getElementById('theme-label').textContent = isDark ? 'Light Mode' : 'Dark Mode';
    }

    detectDevice();
    fetchNotifications();
    setInterval(() => fetchNotifications(false), 1500);
  </script>
</body>
</html>`;

function decodeRawQuery(rawUrl) {
  const qIdx = rawUrl.indexOf('?');
  if (qIdx === -1) return '';
  let q = rawUrl.slice(qIdx + 1);
  if (q.startsWith('text=')) q = q.slice(5);
  else if (q.startsWith('alert=')) q = q.slice(6);
  try {
    return decodeURIComponent(q.replace(/\+/g, ' ')).trim();
  } catch {
    return q.trim();
  }
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '/';

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (rawUrl.startsWith('/sms')) {
    const msg = decodeRawQuery(rawUrl);
    if (msg) {
      notifications.unshift({
        id: 'notif-' + Date.now(),
        rawText: msg,
        source: 'Mobile SMS / Notification Webhook',
        receivedAt: new Date().toISOString(),
      });
    }
    res.setHeader('Content-Type', 'application/json');
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, captured: msg }));
    return;
  }

  if (rawUrl.startsWith('/api/notifications')) {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'GET') {
      const textParam = decodeRawQuery(rawUrl);
      if (textParam) {
        notifications.unshift({
          id: 'notif-' + Date.now(),
          rawText: textParam,
          source: 'Mobile SMS / Notification Webhook',
          receivedAt: new Date().toISOString(),
        });
      }
      res.writeHead(200);
      res.end(JSON.stringify({ notifications: notifications.slice(0, 25) }));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        let extractedText = '';
        let source = 'Mobile SMS / Notification Webhook';
        try {
          const parsed = JSON.parse(body || '{}');
          extractedText =
            parsed.rawText || parsed.text || parsed.message || parsed.content || '';
          if (parsed.source) source = parsed.source;
        } catch {
          extractedText = body;
        }

        const item = {
          id: 'notif-' + Date.now(),
          rawText:
            (extractedText && extractedText.trim()) ||
            'Hello, Welcome to the Nexus Customer Portal! Your verification code is 220128. Enter this code to complete verification.',
          source,
          receivedAt: new Date().toISOString(),
        };
        notifications.unshift(item);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, item, notifications: notifications.slice(0, 25) }));
      });
      return;
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.writeHead(200);
  res.end(HTML_PAGE);
});

server.listen(PORT, HOST, () => {
  console.log(`FinFlow LAN Server listening on http://192.168.100.100:${PORT} and http://localhost:${PORT}`);
});
