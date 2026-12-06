/**
 * 100% Client-Side Receipt Image Preprocessor (HTML5 Canvas).
 * Enhances thermal receipt readability (upscaling/clamping, grayscale luminance,
 * and adaptive contrast boost) completely inside local browser memory.
 * Zero pixels ever leave the user's device.
 */

export interface PreprocessedImageResult {
  /** High-contrast enhanced PNG data URL fed into the local Tesseract WASM worker */
  ocrDataUrl: string;
  /** Original (resized) preview data URL displayed cleanly in the viewfinder */
  previewDataUrl: string;
  width: number;
  height: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected receipt image.'));
    img.src = src;
  });
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read receipt file locally.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed reading receipt file from device.'));
    reader.readAsDataURL(file);
  });
}

export async function preprocessReceiptImage(
  input: Blob | string,
  options?: { enhanceContrast?: boolean; maxDimension?: number }
): Promise<PreprocessedImageResult> {
  const enhanceContrast = options?.enhanceContrast ?? true;
  const maxDimension = options?.maxDimension ?? 1800;

  const rawDataUrl = typeof input === 'string' ? input : await fileToDataUrl(input);
  const img = await loadImageElement(rawDataUrl);

  // Scale down giant phone photos while keeping text crisp for OCR
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = width;
  previewCanvas.height = height;
  const pCtx = previewCanvas.getContext('2d');
  if (!pCtx) throw new Error('Browser canvas is unavailable on this device.');
  pCtx.drawImage(img, 0, 0, width, height);
  const previewDataUrl = previewCanvas.toDataURL('image/jpeg', 0.9);

  if (!enhanceContrast) {
    return { ocrDataUrl: previewDataUrl, previewDataUrl, width, height };
  }

  // Create enhanced grayscale + contrast-stretched copy for thermal receipt OCR
  const ocrCanvas = document.createElement('canvas');
  ocrCanvas.width = width;
  ocrCanvas.height = height;
  const ctx = ocrCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { ocrDataUrl: previewDataUrl, previewDataUrl, width, height };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Step 1: Luminance grayscale & find 2nd/98th percentile brightness bounds
  const hist = new Uint32Array(256);
  const gray = new Uint8Array(width * height);

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    gray[p] = lum;
    hist[lum] += 1;
  }

  const totalPixels = width * height;
  const lowCutoff = totalPixels * 0.02;
  const highCutoff = totalPixels * 0.98;
  let minVal = 0;
  let maxVal = 255;
  let acc = 0;
  for (let v = 0; v < 256; v += 1) {
    acc += hist[v];
    if (acc >= lowCutoff) {
      minVal = v;
      break;
    }
  }
  acc = 0;
  for (let v = 0; v < 256; v += 1) {
    acc += hist[v];
    if (acc >= highCutoff) {
      maxVal = v;
      break;
    }
  }
  const range = Math.max(16, maxVal - minVal);

  // Step 2: Contrast stretch + mild gamma darkening for crisp dark text on clean paper
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    let norm = ((gray[p] - minVal) / range) * 255;
    norm = Math.max(0, Math.min(255, norm));
    // Push light paper closer to white and keep dark ink crisp
    const boosted = norm > 185 ? Math.min(255, norm * 1.12) : norm < 110 ? norm * 0.78 : norm;
    const finalVal = Math.round(Math.max(0, Math.min(255, boosted)));
    data[i] = finalVal;
    data[i + 1] = finalVal;
    data[i + 2] = finalVal;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  const ocrDataUrl = ocrCanvas.toDataURL('image/png');

  return { ocrDataUrl, previewDataUrl, width, height };
}

/**
 * Generates a realistic synthetic thermal paper receipt image on a local canvas
 * so users can test genuine WebAssembly OCR without uploading a personal photo.
 */
export function renderSampleReceiptImage(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 620;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('KEELLS SUPER', 310, 66);

  ctx.font = '18px monospace';
  ctx.fillText('CRESCAT BOULEVARD COLOMBO 03', 310, 100);
  ctx.fillText('TAX INVOICE  INV-884219', 310, 130);
  ctx.fillText('DATE: 01/12/2026 11:45 AM', 310, 160);
  ctx.fillText('----------------------------------------', 310, 194);

  const lines: Array<[string, string]> = [
    ['2x Fresh Organic Strawberries', '4,800.00'],
    ['3x Anchor Salted Butter 227g', '2,700.00'],
    ['2x Harischandra Flour 1kg', '1,300.00'],
    ['1x Farm Fresh Eggs Pack 30', '2,150.00'],
    ['1x Olive Oil Extra Virgin 500ml', '6,450.00'],
  ];

  let y = 242;
  ctx.font = 'bold 19px monospace';
  for (const [desc, price] of lines) {
    ctx.textAlign = 'left';
    ctx.fillText(desc, 42, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 578, y);
    y += 56;
  }

  ctx.textAlign = 'center';
  ctx.font = '18px monospace';
  ctx.fillText('----------------------------------------', 310, y + 12);

  ctx.font = 'bold 21px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SUBTOTAL', 42, y + 58);
  ctx.textAlign = 'right';
  ctx.fillText('17,400.00', 578, y + 58);

  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('NET TOTAL LKR', 42, y + 112);
  ctx.textAlign = 'right';
  ctx.fillText('17,400.00', 578, y + 112);

  ctx.textAlign = 'center';
  ctx.font = '17px monospace';
  ctx.fillText('THANK YOU FOR SHOPPING WITH US', 310, y + 185);

  return canvas.toDataURL('image/png');
}
