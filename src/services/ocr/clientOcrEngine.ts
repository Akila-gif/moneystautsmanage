import { createWorker, type Worker } from 'tesseract.js';
import { preprocessReceiptImage, type PreprocessedImageResult } from './imagePreprocessor';
import { parseReceiptText, type ParsedReceiptData } from './receiptParser';

export interface OcrProgressUpdate {
  stage: 'preprocessing' | 'loading-engine' | 'recognizing' | 'parsing' | 'done';
  message: string;
  progressPct: number;
}

export interface ClientOcrResult {
  rawText: string;
  confidencePct: number;
  durationMs: number;
  previewDataUrl: string;
  ocrDataUrl: string;
  parsed: ParsedReceiptData;
}

let workerPromise: Promise<Worker> | null = null;
let activeProgressCallback: ((update: OcrProgressUpdate) => void) | null = null;

async function getOnDeviceWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      logger: (info) => {
        if (!activeProgressCallback) return;
        const pct = Math.round((info.progress ?? 0) * 100);
        if (info.status === 'recognizing text') {
          activeProgressCallback({
            stage: 'recognizing',
            message: 'Reading receipt text on your device...',
            progressPct: Math.max(25, Math.min(95, 25 + Math.round(pct * 0.7))),
          });
        } else {
          activeProgressCallback({
            stage: 'loading-engine',
            message: 'Preparing private on-device OCR engine...',
            progressPct: Math.max(10, Math.min(25, 10 + Math.round(pct * 0.15))),
          });
        }
      },
    });
  }
  return workerPromise;
}

/**
 * Runs 100% client-side WebAssembly OCR directly in a local Web Worker.
 * Receipt photos are preprocessed locally in canvas and NEVER transmitted to any server.
 */
export async function runClientSideReceiptOcr(
  input: Blob | string,
  options?: {
    enhanceContrast?: boolean;
    onProgress?: (update: OcrProgressUpdate) => void;
  }
): Promise<ClientOcrResult> {
  const start = performance.now();
  const notify = options?.onProgress ?? (() => undefined);

  notify({
    stage: 'preprocessing',
    message: 'Enhancing receipt photo locally on your device...',
    progressPct: 8,
  });

  const prepared: PreprocessedImageResult = await preprocessReceiptImage(input, {
    enhanceContrast: options?.enhanceContrast ?? true,
  });

  activeProgressCallback = notify;
  try {
    const worker = await getOnDeviceWorker();
    const { data } = await worker.recognize(prepared.ocrDataUrl);

    notify({
      stage: 'parsing',
      message: 'Extracting shop name, items & totals locally...',
      progressPct: 97,
    });

    const rawText = (data.text ?? '').trim();
    const parsed = parseReceiptText(rawText);
    const confidencePct = Math.round(Math.max(0, Math.min(100, data.confidence ?? 0)));
    const durationMs = Math.round(performance.now() - start);

    notify({
      stage: 'done',
      message: 'Private on-device scan complete',
      progressPct: 100,
    });

    return {
      rawText,
      confidencePct,
      durationMs,
      previewDataUrl: prepared.previewDataUrl,
      ocrDataUrl: prepared.ocrDataUrl,
      parsed,
    };
  } finally {
    activeProgressCallback = null;
  }
}

/**
 * Optional cleanup if the host app wants to free local WASM worker memory.
 */
export async function terminateClientOcrWorker(): Promise<void> {
  if (!workerPromise) return;
  const worker = await workerPromise;
  await worker.terminate();
  workerPromise = null;
}
