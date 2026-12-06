import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Eye,
  FileText,
  Flashlight,
  FlashlightOff,
  Lock,
  MessageSquare,
  PenLine,
  Plus,
  PlusCircle,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  Trash2,
  Upload,
  Wallet,
  Zap,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  ChipSelector,
  DataTable,
  PageHeader,
  ProgressBar,
  SegmentedControl,
  SelectInput,
  TextInput,
  type ColumnDef,
} from '../../components/common';
import {
  renderSampleReceiptImage,
  runClientSideReceiptOcr,
  type OcrProgressUpdate,
  type ReceiptCategoryLabel,
} from '../../services/ocr';
import type { MerchantCategoryKey, ScannedLineItemDto } from '../../types/domain';

const INITIAL_LINE_ITEMS: ScannedLineItemDto[] = [
  { id: 'li-1', description: 'Fresh Organic Strawberries 500g', qty: 2, priceLkr: 4800 },
  { id: 'li-2', description: 'Anchor Salted Butter 227g', qty: 3, priceLkr: 2700 },
  { id: 'li-3', description: 'Harischandra Whole Wheat Flour 1kg', qty: 2, priceLkr: 1300 },
  { id: 'li-4', description: 'Farm Fresh Eggs (Pack of 30)', qty: 1, priceLkr: 2150 },
  { id: 'li-5', description: 'Olive Oil Extra Virgin 500ml', qty: 1, priceLkr: 6450 },
];

const LABEL_TO_KEY: Record<ReceiptCategoryLabel, Exclude<MerchantCategoryKey, 'All'>> = {
  'Groceries & Essentials': 'Groceries',
  'Dining & Cafes': 'Food',
  'Household Supplies': 'Groceries',
  'Transport & Fuel': 'Transport',
};

type EntryMode = 'scan' | 'manual';

const QUICK_SHOP_PICKS: Array<{
  label: string;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
}> = [
  { label: 'Keells Super', categoryKey: 'Groceries' },
  { label: 'Cargills Food City', categoryKey: 'Groceries' },
  { label: 'Uber Ride', categoryKey: 'Transport' },
  { label: 'PickMe Ride', categoryKey: 'Transport' },
  { label: 'Uber Eats', categoryKey: 'Food' },
  { label: 'PickMe Food', categoryKey: 'Food' },
  { label: 'Dialog Axiata', categoryKey: 'Utilities' },
];

export const BillScannerPage: React.FC = () => {
  const {
    commitScannedBill,
    logQuickExpense,
    envelopes,
    smsQueue,
    navigate,
    goBack,
    pushToast,
  } = useAuraApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [entryMode, setEntryMode] = useState<EntryMode>('scan');

  // Manual Entry State
  const [manualMerchant, setManualMerchant] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualCategory, setManualCategory] = useState<Exclude<MerchantCategoryKey, 'All'>>('Groceries');
  const [manualMethod, setManualMethod] = useState('ComBank Visa •••• 4821');
  const [manualDate, setManualDate] = useState(() =>
    new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
  );
  const [manualNote, setManualNote] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  const [cameraSource, setCameraSource] = useState<'rear' | 'laptop'>('rear');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Client-Side OCR State (100% local in browser memory)
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [enhancedOcrUrl, setEnhancedOcrUrl] = useState<string | null>(null);
  const [showEnhancedView, setShowEnhancedView] = useState(false);
  const [enhanceContrast, setEnhanceContrast] = useState(true);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<OcrProgressUpdate | null>(null);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [ocrDurationMs, setOcrDurationMs] = useState<number | null>(null);
  const [rawOcrText, setRawOcrText] = useState<string>('');

  // Editable Bill Fields
  const [merchant, setMerchant] = useState('Keells Super — Crescat Boulevard');
  const [billDate, setBillDate] = useState('Dec 01, 2026 • 11:45 AM');
  const [invoiceRef, setInvoiceRef] = useState('INV-884219');
  const [envelope, setEnvelope] = useState<ReceiptCategoryLabel>('Groceries & Essentials');
  const [items, setItems] = useState<ScannedLineItemDto[]>(INITIAL_LINE_ITEMS);

  const totalLkr = items.reduce((acc, it) => acc + it.priceLkr, 0);
  const netTotal = totalLkr / 1.18;
  const taxTotal = totalLkr - netTotal;

  // Always stop device camera stream cleanly on unmount
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(
    async (sourceOverride?: 'rear' | 'laptop', silentError = false) => {
      const targetSource = sourceOverride ?? cameraSource;
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const msg = 'Live camera is not available in this browser. You can upload a receipt photo instead.';
        setCameraError(msg);
        if (!silentError) pushToast('Camera Unavailable', msg, 'info');
        return;
      }
      try {
        stopCamera();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: targetSource === 'laptop' ? 'user' : { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setCameraActive(true);

        // Detect hardware camera flash / torch capability if available on this device
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        } else {
          setTorchSupported(false);
        }
        setTorchOn(false);

        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play();
          }
        });
      } catch {
        const msg = 'Camera permission denied or no camera found. Allow camera access or upload a photo.';
        setCameraError(msg);
        if (!silentError) pushToast('Camera Not Started', msg, 'info');
      }
    },
    [cameraSource, pushToast, stopCamera]
  );

  const toggleTorch = async () => {
    const videoTrack = streamRef.current?.getVideoTracks()[0];
    if (!videoTrack || !torchSupported) return;
    const nextState = !torchOn;
    try {
      await videoTrack.applyConstraints({
        advanced: [{ torch: nextState } as MediaTrackConstraintSet],
      });
      setTorchOn(nextState);
    } catch {
      setTorchSupported(false);
      setTorchOn(false);
      pushToast('Flash Unavailable', 'Your browser or camera does not allow flash control here.', 'info');
    }
  };

  // Auto-open live camera as soon as Scan Receipt page opens (or when switching back to Scan mode)
  useEffect(() => {
    if (entryMode === 'scan' && !capturedPreviewUrl) {
      void startCamera(cameraSource, true);
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryMode]);

  const handleSwitchCamera = () => {
    const nextSource: 'rear' | 'laptop' = cameraSource === 'rear' ? 'laptop' : 'rear';
    setCameraSource(nextSource);
    setCapturedPreviewUrl(null);
    setEnhancedOcrUrl(null);
    void startCamera(nextSource, false);
  };

  const handleRetakeLiveCamera = () => {
    setCapturedPreviewUrl(null);
    setEnhancedOcrUrl(null);
    setShowEnhancedView(false);
    void startCamera(cameraSource, false);
  };

  /**
   * Runs 100% client-side Tesseract.js WebAssembly OCR on the given Blob or Data URL.
   * Zero bytes of the image ever leave this device.
   */
  const processReceiptLocally = async (source: Blob | string, contrastMode = enhanceContrast) => {
    setOcrRunning(true);
    setOcrProgress({
      stage: 'preprocessing',
      message: 'Preparing image locally on your device...',
      progressPct: 5,
    });

    try {
      const result = await runClientSideReceiptOcr(source, {
        enhanceContrast: contrastMode,
        onProgress: (update) => setOcrProgress(update),
      });

      setCapturedPreviewUrl(result.previewDataUrl);
      setEnhancedOcrUrl(result.ocrDataUrl);
      setRawOcrText(result.rawText);
      setOcrConfidence(result.confidencePct);
      setOcrDurationMs(result.durationMs);

      setMerchant(result.parsed.merchant);
      setBillDate(result.parsed.billDate);
      setInvoiceRef(result.parsed.invoiceRef);
      setEnvelope(result.parsed.categoryLabel);

      if (result.parsed.items.length > 0) {
        setItems(result.parsed.items);
      }

      pushToast(
        'Private On-Device OCR Complete',
        `Read ${result.parsed.items.length} item(s) from ${result.parsed.merchant} locally (${result.confidencePct}% match, ${(
          result.durationMs / 1000
        ).toFixed(1)}s).`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not read receipt photo.';
      pushToast('Scan Failed', message, 'error');
    } finally {
      setOcrRunning(false);
    }
  };

  const captureFromLiveCamera = () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;

    setFlashing(true);
    setTimeout(() => setFlashing(false), 180);

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frameDataUrl = canvas.toDataURL('image/png');

    stopCamera();
    void processReceiptLocally(frameDataUrl);
  };

  const handleFilePicked = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Unsupported File', 'Please select a receipt photo (PNG, JPG, or WEBP).', 'error');
      return;
    }
    stopCamera();
    void processReceiptLocally(file);
  };

  const handleRunSampleOcr = () => {
    stopCamera();
    setFlashing(true);
    setTimeout(() => setFlashing(false), 160);
    const sampleDataUrl = renderSampleReceiptImage();
    if (sampleDataUrl) {
      void processReceiptLocally(sampleDataUrl);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFilePicked(file);
  };

  const addLineItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `li-${Date.now()}`, description: 'New Item', qty: 1, priceLkr: 1000 },
    ]);
  };

  const updateItem = (id: string, patch: Partial<ScannedLineItemDto>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleCommit = async () => {
    setSubmitting(true);
    try {
      // PRIVACY GUARANTEE: Only structured text/amounts are saved — never the receipt image!
      await commitScannedBill({
        merchant,
        billDate,
        invoiceRef,
        category: envelope,
        categoryKey: LABEL_TO_KEY[envelope],
        items,
        totalLkr,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const lineColumns: Array<ColumnDef<ScannedLineItemDto>> = [
    {
      key: 'description',
      header: 'Item Name',
      render: (row) => (
        <input
          value={row.description}
          onChange={(e) => updateItem(row.id, { description: e.target.value })}
          className="w-full bg-transparent text-xs font-medium focus:outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
      ),
    },
    {
      key: 'qty',
      header: 'Qty',
      align: 'center',
      widthClass: 'w-16',
      render: (row) => (
        <input
          type="number"
          min={1}
          value={row.qty}
          onChange={(e) => updateItem(row.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
          className="w-12 text-center bg-transparent mono-nums focus:outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
      ),
    },
    {
      key: 'price',
      header: 'Price (LKR)',
      align: 'right',
      widthClass: 'w-28',
      render: (row) => (
        <input
          type="number"
          value={row.priceLkr}
          onChange={(e) => updateItem(row.id, { priceLkr: Number(e.target.value) || 0 })}
          className="w-24 text-right bg-transparent mono-nums font-bold focus:outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
      ),
    },
    {
      key: 'del',
      header: 'Del',
      align: 'center',
      widthClass: 'w-12',
      render: (row) => (
        <button
          type="button"
          onClick={() => removeItem(row.id)}
          className="p-1 opacity-60 hover:opacity-100 hover:text-[#FF3B30]"
          aria-label="Remove item"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  const handleModeChange = (nextMode: EntryMode) => {
    if (nextMode === 'manual') {
      stopCamera();
    }
    setEntryMode(nextMode);
  };

  const handleSaveManualExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(manualAmount.replace(/[^0-9.]/g, ''));
    if (!manualMerchant.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      pushToast('Check Details', 'Please enter a shop name and a valid LKR amount.', 'error');
      return;
    }
    setSavingManual(true);
    try {
      await logQuickExpense({
        merchant: manualMerchant.trim(),
        categoryKey: manualCategory,
        amountLkr: numeric,
        paymentMethod: manualMethod,
        note: manualNote.trim() || `${manualDate} • ${manualMerchant.trim()}`,
      });
      setManualMerchant('');
      setManualAmount('');
      setManualNote('');
    } finally {
      setSavingManual(false);
    }
  };

  const selectedEnvelope = envelopes.find((env) => env.categoryKey === manualCategory) ?? envelopes[0];
  const parsedManualAmount = Number(manualAmount.replace(/[^0-9.]/g, '')) || 0;
  const projectedSpent = (selectedEnvelope?.spentLkr ?? 0) + parsedManualAmount;
  const projectedCap = selectedEnvelope?.capLkr ?? 50000;
  const projectedPct = projectedCap > 0 ? Math.min(100, Math.round((projectedSpent / projectedCap) * 100)) : 0;
  const projectedLeft = projectedCap - projectedSpent;

  const activeImageSrc = showEnhancedView && enhancedOcrUrl ? enhancedOcrUrl : capturedPreviewUrl;

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb={entryMode === 'scan' ? 'Aura Wealth › Scan a Bill' : 'Aura Wealth › Add Expense Manually'}
        title={entryMode === 'scan' ? 'Scan a Receipt' : 'Add Expense Manually'}
        onBack={goBack}
      />

      {/* Centered Mode Switcher (Scan Bill vs Add Manually) */}
      <div className="flex justify-center">
        <SegmentedControl<EntryMode>
          value={entryMode}
          onChange={handleModeChange}
          size="md"
          options={[
            { value: 'scan', label: 'Scan Bill', icon: <Camera className="w-3.5 h-3.5" /> },
            { value: 'manual', label: 'Add Manually', icon: <PenLine className="w-3.5 h-3.5" /> },
          ]}
        />
      </div>

      {entryMode === 'manual' ? (
        <div key="manual-mode" className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-spring-in">
          {/* LEFT: CLEAN MANUAL EXPENSE FORM */}
          <Card
            className="xl:col-span-7 space-y-4"
            title={
              <span className="inline-flex items-center gap-2">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.12))',
                    color: 'var(--accent-primary, #007AFF)',
                  }}
                >
                  <PenLine className="w-4 h-4" />
                </span>
                <span>Enter Expense Details</span>
              </span>
            }
            subtitle="Quickly log cash, card, Koko, Mintpay, or QR spending into your monthly budget"
          >
            {/* Quick Sri Lankan Shop Presets */}
            <div className="space-y-1.5">
              <div
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-tertiary)' }}
              >
                Quick Pick a Shop (or type any shop below)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SHOP_PICKS.map((pick) => {
                  const selected = manualMerchant === pick.label;
                  return (
                    <button
                      key={pick.label}
                      type="button"
                      onClick={() => {
                        setManualMerchant(pick.label);
                        setManualCategory(pick.categoryKey);
                      }}
                      className="px-2.5 py-1.5 rounded-xl border text-xs font-semibold apple-spring apple-press"
                      style={
                        selected
                          ? {
                              backgroundColor: 'var(--accent-primary, #007AFF)',
                              borderColor: 'var(--accent-primary, #007AFF)',
                              color: '#FFFFFF',
                            }
                          : {
                              backgroundColor: 'var(--bg-muted)',
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {pick.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={(e) => void handleSaveManualExpense(e)} className="space-y-4 pt-1">
              <TextInput
                label="Shop / Merchant Name"
                value={manualMerchant}
                onChange={(e) => setManualMerchant(e.target.value)}
                placeholder="e.g. Keells Super, Arpico, Barista, Uber, Local Shop"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput
                  label="Amount (LKR)"
                  type="number"
                  min={1}
                  step="any"
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  placeholder="e.g. 4500"
                  rightAdornment={
                    <span className="text-[10px] font-bold mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                      LKR
                    </span>
                  }
                  monospace
                />
                <TextInput
                  label="Date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  placeholder="Dec 04, 2026"
                />
              </div>

              <ChipSelector<Exclude<MerchantCategoryKey, 'All'>>
                label="Category"
                value={manualCategory}
                onChange={setManualCategory}
                options={[
                  { value: 'Groceries', label: 'Groceries' },
                  { value: 'Transport', label: 'Transport' },
                  { value: 'Food', label: 'Food & Cafes' },
                  { value: 'Utilities', label: 'Utilities & Bills' },
                ]}
              />

              <SelectInput
                label="Paid With"
                value={manualMethod}
                onChange={setManualMethod}
                options={[
                  { value: 'ComBank Visa •••• 4821', label: 'ComBank Visa •••• 4821' },
                  { value: 'NTB Amex •••• 1042', label: 'NTB Amex •••• 1042' },
                  { value: 'HNB Debit •••• 6619', label: 'HNB Debit •••• 6619' },
                  { value: 'Koko (3x Split)', label: 'Koko (3x Split)' },
                  { value: 'Mintpay (3x Split)', label: 'Mintpay (3x Split)' },
                  { value: 'FriMi Wallet', label: 'FriMi Wallet' },
                  { value: 'Dialog Genie', label: 'Dialog Genie' },
                  { value: 'LankaQR', label: 'LankaQR' },
                  { value: 'Cash', label: 'Cash' },
                ]}
              />

              <TextInput
                label="Short Note (Optional)"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="e.g. Weekly groceries, lunch with team, fuel top-up"
              />

              <div
                className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => navigate('monthly-spending')}
                >
                  View Monthly Spending
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={savingManual}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Save Expense
                </Button>
              </div>
            </form>
          </Card>

          {/* RIGHT: LIVE BUDGET IMPACT & RECENT ENTRIES */}
          <div className="xl:col-span-5 space-y-4">
            {selectedEnvelope && (
              <Card
                title={
                  <span className="inline-flex items-center gap-2">
                    <Wallet className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
                    <span>Budget Preview: {selectedEnvelope.title}</span>
                  </span>
                }
                subtitle="See how this expense affects your monthly limit before saving"
                headerRight={
                  <Badge tone={projectedLeft >= 0 ? 'green' : 'red'}>
                    {projectedLeft >= 0 ? 'Within Budget' : 'Over Limit'}
                  </Badge>
                }
                className="space-y-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-tertiary)' }}>
                      After Saving
                    </div>
                    <div className="text-2xl font-extrabold mono-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                      Rs. {projectedSpent.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-tertiary)' }}>
                      Monthly Limit
                    </div>
                    <div className="text-sm font-bold mono-nums mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Rs. {projectedCap.toLocaleString('en-US')}
                    </div>
                  </div>
                </div>

                <ProgressBar
                  heightClass="h-2.5"
                  showLegend={false}
                  segments={[
                    {
                      id: 'projected',
                      label: selectedEnvelope.title,
                      pct: projectedPct,
                      color: projectedPct >= 95 ? '#FF3B30' : projectedPct >= 80 ? '#FF9500' : selectedEnvelope.accentHex,
                    },
                  ]}
                />

                <div
                  className="p-3 rounded-xl border text-xs flex items-center justify-between"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {projectedLeft >= 0 ? 'Remaining left in category' : 'Over monthly limit by'}
                  </span>
                  <strong
                    className="mono-nums"
                    style={{ color: projectedLeft >= 0 ? '#34C759' : '#FF3B30' }}
                  >
                    Rs. {Math.abs(projectedLeft).toLocaleString('en-US')}
                  </strong>
                </div>
              </Card>
            )}

            <Card
              title="Recently Added"
              subtitle="Your latest saved bills and manual expenses"
            >
              <div className="space-y-2.5">
                {smsQueue.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-2.5"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[10px] shrink-0"
                        style={{ backgroundColor: item.badgeBg, color: item.badgeText }}
                      >
                        {item.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                          {item.merchant}
                        </div>
                        <div className="text-[10px] truncate" style={{ color: 'var(--text-tertiary)' }}>
                          {item.categoryKey} • {item.source}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold mono-nums shrink-0" style={{ color: 'var(--text-primary)' }}>
                      Rs. {item.amountLkr.toLocaleString('en-US')}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      ) : (
      <div key="scan-mode" className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-spring-in">
        {/* LEFT COLUMN: FULL-HEIGHT CLIENT-SIDE CAMERA & PRIVATE OCR VIEWFINDER */}
        <Card className="xl:col-span-6 space-y-3" padding="sm">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              handleFilePicked(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />

          {/* Large iOS-Style Camera Viewfinder with Overlaid Switch Cam & Shutter Controls */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`relative w-full min-h-[440px] sm:min-h-[540px] lg:min-h-[600px] bg-[#0C0D12] rounded-2xl overflow-hidden shadow-xl flex items-center justify-center border-2 apple-spring ${
              dragOver ? 'border-[#007AFF] scale-[1.01]' : 'border-slate-800'
            }`}
          >
            {flashing && <div className="absolute inset-0 bg-white z-40 opacity-85" />}

            {/* Top Viewfinder HUD */}
            <div className="absolute top-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 z-20">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white text-[11px] font-semibold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    ocrRunning
                      ? 'bg-[#FF9500] animate-ping'
                      : cameraActive || capturedPreviewUrl
                      ? 'bg-[#34C759]'
                      : 'bg-[#007AFF]'
                  }`}
                />
                <span>
                  {ocrRunning
                    ? `Reading Locally (${ocrProgress?.progressPct ?? 10}%)`
                    : cameraActive
                    ? cameraSource === 'rear'
                      ? 'Back Camera Live'
                      : 'Front Camera Live'
                    : ocrConfidence !== null
                    ? `On-Device OCR • ${ocrConfidence}% Match`
                    : 'Camera Off • Ready to Upload'}
                </span>
              </span>

              <div className="flex items-center gap-1.5">
                {cameraActive && torchSupported && (
                  <button
                    type="button"
                    onClick={() => void toggleTorch()}
                    className={`px-2.5 py-1.5 rounded-full backdrop-blur-md text-[11px] font-semibold flex items-center gap-1 apple-spring cursor-pointer ${
                      torchOn
                        ? 'bg-[#FFCC00] text-[#1C1C1E] shadow-sm'
                        : 'bg-black/70 text-white hover:bg-black/90'
                    }`}
                    title={torchOn ? 'Turn Flash Off' : 'Turn Flash On'}
                    aria-label={torchOn ? 'Turn Flash Off' : 'Turn Flash On'}
                  >
                    {torchOn ? <Flashlight className="w-3.5 h-3.5" /> : <FlashlightOff className="w-3.5 h-3.5" />}
                    <span>{torchOn ? 'Flash ON' : 'Flash'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setEnhanceContrast((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white text-[11px] font-semibold flex items-center gap-1 hover:bg-black/90 cursor-pointer"
                  title="Boost paper receipt contrast locally before reading"
                >
                  <Zap className={`w-3 h-3 ${enhanceContrast ? 'text-[#34C759]' : 'text-gray-400'}`} />
                  <span>Enhance: {enhanceContrast ? 'ON' : 'OFF'}</span>
                </button>

                {cameraActive && (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="p-1.5 rounded-full bg-black/70 backdrop-blur-md text-white/90 hover:bg-[#FF3B30] hover:text-white apple-spring cursor-pointer"
                    title="Turn Off Camera"
                    aria-label="Turn Off Camera"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* MODE A: LIVE DEVICE VIDEO */}
            {cameraActive && (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover"
                />
                {/* Receipt Optical Guide Corners */}
                <div className="pointer-events-none absolute inset-x-8 sm:inset-x-12 top-16 bottom-32 border-2 border-dashed border-white/55 rounded-2xl" />
              </>
            )}

            {/* MODE B: CAPTURED OR UPLOADED PHOTO */}
            {!cameraActive && activeImageSrc && (
              <img
                src={activeImageSrc}
                alt="Scanned receipt preview"
                className="w-full h-full max-h-[600px] object-contain bg-[#111217] p-3 pb-28"
              />
            )}

            {/* MODE C: FALLBACK PROMPT (if camera permission denied or turned off) */}
            {!cameraActive && !activeImageSrc && (
              <div className="text-center px-6 py-8 pb-28 max-w-sm space-y-3 z-10">
                <div className="w-14 h-14 rounded-2xl bg-white/10 text-white mx-auto flex items-center justify-center">
                  <Camera className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white">
                    Start Camera or Upload a Receipt
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Drag &amp; drop a PNG/JPG bill here, allow camera access, or test private on-device OCR right away.
                  </p>
                </div>
                {cameraError && (
                  <p className="text-[11px] text-[#FF9F0A] bg-black/45 px-3 py-1.5 rounded-lg">
                    {cameraError}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="xs"
                    leftIcon={<Camera className="w-3.5 h-3.5" />}
                    onClick={() => void startCamera(cameraSource, false)}
                  >
                    Enable Camera
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                    onClick={handleRunSampleOcr}
                  >
                    Test Real OCR
                  </Button>
                </div>
              </div>
            )}

            {/* Live Client-Side OCR Progress Overlay */}
            {ocrRunning && ocrProgress && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-white/15 text-white flex items-center justify-center">
                  <Lock className="w-5 h-5 animate-pulse" />
                </div>
                <div className="space-y-1 max-w-xs w-full">
                  <div className="text-xs font-bold text-white">{ocrProgress.message}</div>
                  <div className="text-[11px] text-slate-300 mono-nums">
                    {ocrProgress.progressPct}% • Running locally inside your browser
                  </div>
                  <div className="pt-1">
                    <ProgressBar
                      heightClass="h-2"
                      showLegend={false}
                      segments={[
                        {
                          id: 'ocr',
                          label: 'Progress',
                          pct: ocrProgress.progressPct,
                          color: '#34C759',
                        },
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Quick Photo Inspection Pills above Bottom Camera Controls (when photo is captured) */}
            {!cameraActive && capturedPreviewUrl && !ocrRunning && (
              <div className="absolute bottom-28 left-3.5 right-3.5 flex flex-wrap items-center justify-center gap-2 z-20">
                <button
                  type="button"
                  onClick={() => setShowEnhancedView((v) => !v)}
                  className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[11px] font-medium flex items-center gap-1.5 hover:bg-black/90 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#34C759]" />
                  <span>{showEnhancedView ? 'Enhanced View' : 'Original Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void processReceiptLocally(capturedPreviewUrl, enhanceContrast)}
                  className="px-3 py-1 rounded-full bg-white text-[#1C1C1E] text-[11px] font-bold shadow apple-press flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Re-Read</span>
                </button>
              </div>
            )}

            {/* OVERLAID NATIVE iOS CAMERA CONTROL BAR (Upload | Big Shutter | Switch Camera) */}
            <div className="absolute bottom-0 inset-x-0 pt-10 pb-5 px-6 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between z-20">
              {/* Left: Upload Photo OR Retake Camera */}
              {!cameraActive && capturedPreviewUrl ? (
                <button
                  type="button"
                  disabled={ocrRunning}
                  onClick={handleRetakeLiveCamera}
                  className="flex flex-col items-center gap-1 text-white/95 hover:text-white apple-press disabled:opacity-45 cursor-pointer"
                  title="Retake with Live Camera"
                >
                  <span className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <Camera className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-semibold">Retake</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={ocrRunning}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-1 text-white/95 hover:text-white apple-press disabled:opacity-45 cursor-pointer"
                  title="Upload Receipt Photo"
                >
                  <span className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-semibold">Upload</span>
                </button>
              )}

              {/* Center: Tactile Apple White-Ring Shutter Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  disabled={ocrRunning}
                  onClick={() => {
                    if (cameraActive) {
                      captureFromLiveCamera();
                    } else if (capturedPreviewUrl) {
                      void processReceiptLocally(capturedPreviewUrl, enhanceContrast);
                    } else {
                      handleRunSampleOcr();
                    }
                  }}
                  className="w-[68px] h-[68px] rounded-full border-[4px] border-white p-1.5 flex items-center justify-center shadow-2xl apple-spring-snappy active:scale-90 disabled:opacity-45 cursor-pointer"
                  title={cameraActive ? 'Snap Photo & Read Locally' : 'Scan Receipt'}
                  aria-label="Capture Receipt"
                >
                  <span className="w-full h-full rounded-full bg-white hover:bg-white/90 flex items-center justify-center text-[#1C1C1E]" />
                </button>
                <span className="text-[10px] font-semibold text-white/85">
                  {cameraActive ? 'Snap Bill' : capturedPreviewUrl ? 'Scan Again' : 'Test Scan'}
                </span>
              </div>

              {/* Right: Switch Camera (Back <-> Front/Laptop) */}
              <button
                type="button"
                disabled={ocrRunning}
                onClick={handleSwitchCamera}
                className="flex flex-col items-center gap-1 text-white/95 hover:text-white apple-press disabled:opacity-45 cursor-pointer"
                title={cameraSource === 'rear' ? 'Switch to Front / Laptop Camera' : 'Switch to Back Camera'}
                aria-label="Switch Camera"
              >
                <span className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center">
                  <SwitchCamera className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-semibold">Switch Cam</span>
              </button>
            </div>
          </div>

          {/* Raw Extracted Text Inspector (Proves 100% Client-Side OCR Output) */}
          <details
            className="rounded-xl border p-3 text-xs"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-hairline)' }}
          >
            <summary
              className="cursor-pointer font-semibold flex items-center justify-between gap-2 select-none"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#007AFF]" />
                <span>Raw Text Read on This Device</span>
              </span>
              {ocrDurationMs !== null && (
                <span className="text-[10px] mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                  {(ocrDurationMs / 1000).toFixed(1)}s • {ocrConfidence ?? 0}% confidence
                </span>
              )}
            </summary>
            <pre
              className="mt-2.5 p-2.5 rounded-lg border text-[11px] mono-nums whitespace-pre-wrap max-h-44 overflow-y-auto custom-scroll"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {rawOcrText || 'No scan run yet. Upload a receipt photo, snap with your camera, or click "Test Real OCR" to see the exact text read locally on your device.'}
            </pre>
          </details>
        </Card>

        {/* RIGHT COLUMN: EXTRACTED BILL DETAILS */}
        <Card
          className="xl:col-span-6 space-y-4"
          title={
            <span className="inline-flex items-center gap-2">
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.12))',
                  color: 'var(--accent-primary, #007AFF)',
                }}
              >
                <Receipt className="w-4 h-4" />
              </span>
              <span>Bill Details</span>
            </span>
          }
          subtitle="Review or edit the items read locally before saving"
          headerRight={
            <Badge tone={ocrConfidence !== null ? 'green' : 'blue'}>
              {ocrConfidence !== null ? `Local OCR ${ocrConfidence}%` : 'Ready'}
            </Badge>
          }
        >
          {/* Privacy + SMS Auto-Match Box */}
          <Card muted padding="sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#EAF9EE] text-[#34C759] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-tertiary)' }}>
                    Privacy-First Bill Save
                  </div>
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                    Only text &amp; amounts (LKR {totalLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}) are saved — photo stays local
                  </div>
                </div>
              </div>
              <Badge tone="green" solid>
                Private
              </Badge>
            </div>
          </Card>

          {/* Form Metadata Grid */}
          <Card muted padding="sm" className="space-y-3">
            <TextInput
              label="Shop Name"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              rightAdornment={
                <Badge tone="green">
                  <ShieldCheck className="w-3 h-3" /> Local
                </Badge>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextInput
                label="Date & Time"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
              />
              <TextInput
                label="Bill Number"
                value={invoiceRef}
                onChange={(e) => setInvoiceRef(e.target.value)}
                monospace
              />
            </div>

            <ChipSelector<ReceiptCategoryLabel>
              label="Category"
              value={envelope}
              onChange={setEnvelope}
              options={[
                { value: 'Groceries & Essentials', label: 'Groceries' },
                { value: 'Dining & Cafes', label: 'Food & Cafes' },
                { value: 'Household Supplies', label: 'Home Items' },
                { value: 'Transport & Fuel', label: 'Transport & Fuel' },
              ]}
            />

            <div
              className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-tertiary)' }}>
                  Total Amount
                </div>
                <div className="text-xl font-extrabold mono-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  <span className="text-xs mr-1" style={{ color: 'var(--accent-primary, #007AFF)' }}>
                    LKR
                  </span>
                  {totalLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="text-right text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                <div>
                  Before Tax:{' '}
                  <strong className="mono-nums" style={{ color: 'var(--text-primary)' }}>
                    LKR {netTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>
                <div>
                  Est. VAT (18%):{' '}
                  <strong className="mono-nums" style={{ color: 'var(--text-primary)' }}>
                    LKR {taxTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>
            </div>
          </Card>

          {/* Line Items DataTable */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-tertiary)' }}>
                Items on Bill ({items.length})
              </span>
              <Button
                variant="subtle"
                size="xs"
                leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                onClick={addLineItem}
              >
                Add Item
              </Button>
            </div>

            <div className="rounded-xl border p-1" style={{ borderColor: 'var(--border-hairline)' }}>
              <DataTable<ScannedLineItemDto>
                columns={lineColumns}
                data={items}
                keyExtractor={(r) => r.id}
                minWidthClass="min-w-[420px]"
                emptyMessage="No items extracted yet. Upload a receipt photo or click Add Item."
              />
            </div>
          </div>

          {/* Actions */}
          <div
            className="pt-2 border-t flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                stopCamera();
                navigate('overview');
                pushToast('Cancelled', 'Returned to Home Overview.', 'info');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={submitting}
              disabled={ocrRunning}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
              onClick={() => void handleCommit()}
            >
              Save Bill
            </Button>
          </div>
        </Card>
      </div>
      )}
    </div>
  );
};
