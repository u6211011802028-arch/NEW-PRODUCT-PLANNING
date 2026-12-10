export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentDateTimeString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function formatDisplayDate(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  // Already YYYY-MM-DD or YYYY-MM-DD HH:mm
  return val;
}

/**
 * Converts standard Google Drive share links into direct embeddable thumbnail URLs
 * so users can paste Google Drive image links directly.
 */
export function normalizeProductImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Match https://drive.google.com/file/d/<ID>/view...
  const driveFileMatch = trimmed.match(
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/
  );
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w600`;
  }

  // Match https://drive.google.com/open?id=<ID> or uc?id=<ID>
  const driveIdMatch = trimmed.match(
    /drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/
  );
  if (driveIdMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w600`;
  }

  return trimmed;
}

/**
 * Resizes and compresses an uploaded image File into a compact Data URL
 * guaranteed to fit inside Google Sheets' 50,000-character cell limit
 * and stay lightweight in browser localStorage.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxChars = 36000
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพ (.jpg, .png, .webp)');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้ กรุณาลองไฟล์อื่น'));
      el.src = objectUrl;
    });

    const maxSteps = [
      { maxDim: 420, quality: 0.76 },
      { maxDim: 340, quality: 0.68 },
      { maxDim: 260, quality: 0.6 },
      { maxDim: 200, quality: 0.5 },
    ];

    let result = '';
    for (const step of maxSteps) {
      const scale = Math.min(
        1,
        step.maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('เบราว์เซอร์ไม่รองรับการย่อรูปภาพ');
      }

      // Fill white background so transparent PNGs convert cleanly to JPEG
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      result = canvas.toDataURL('image/jpeg', step.quality);
      if (result.length <= maxChars) {
        return result;
      }
    }

    if (result.length > 48000) {
      throw new Error(
        'รูปภาพมีขนาดใหญ่เกินกว่าจะบันทึกลง Google Sheet ได้ กรุณาใช้รูปที่เล็กลงหรือวางลิงก์รูปภาพแทน'
      );
    }

    return result;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
