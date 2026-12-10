import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Trash2, Upload } from 'lucide-react';
import {
  compressImageFileToDataUrl,
  normalizeProductImageUrl,
} from '../utils/npdHelpers';

interface ProductImageFieldProps {
  value?: string;
  onChange: (nextImageUrl: string) => void;
  productLabel?: string;
}

export const ProductImageField: React.FC<ProductImageFieldProps> = ({
  value = '',
  onChange,
  productLabel = 'รูปสินค้า',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const cleanValue = (value || '').trim();

  useEffect(() => {
    setPreviewFailed(false);
  }, [cleanValue]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImgError(null);
    setIsProcessing(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      onChange(compressed);
      setUrlInputOpen(false);
    } catch (err) {
      setImgError(
        err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyUrl = () => {
    setImgError(null);
    const normalized = normalizeProductImageUrl(urlDraft);
    if (!normalized) {
      setImgError('กรุณาวางลิงก์รูปภาพที่ถูกต้อง');
      return;
    }
    onChange(normalized);
    setUrlDraft('');
    setUrlInputOpen(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-700">
          รูปสินค้า (Product Image)
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5 text-blue-700" />
            {isProcessing ? 'กำลังย่อรูป...' : 'อัปโหลดรูป'}
          </button>
          <button
            type="button"
            onClick={() => {
              setUrlInputOpen((prev) => !prev);
              setUrlDraft(cleanValue.startsWith('http') ? cleanValue : '');
              setImgError(null);
            }}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Link2 className="h-3.5 w-3.5 text-slate-500" />
            วางลิงก์รูป
          </button>
          {cleanValue && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setImgError(null);
                setUrlInputOpen(false);
              }}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              ลบรูป
            </button>
          )}
        </div>
      </div>

      {urlInputOpen && (
        <div className="flex items-center gap-1.5">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApplyUrl();
              }
            }}
            placeholder="วางลิงก์รูปภาพ หรือลิงก์ Google Drive ที่เปิดแชร์แล้ว"
            className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleApplyUrl}
            className="shrink-0 whitespace-nowrap rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            ใช้รูปนี้
          </button>
        </div>
      )}

      {imgError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
          {imgError}
        </div>
      )}

      <div className="flex items-center gap-3.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        {cleanValue && !previewFailed ? (
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <img
              src={cleanValue}
              alt={productLabel}
              referrerPolicy="no-referrer"
              onError={() => setPreviewFailed(true)}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white text-slate-400 transition-colors hover:border-blue-400 hover:text-blue-700"
          >
            <ImageIcon className="h-5 w-5" />
            <span className="text-[10px] font-medium">เพิ่มรูป</span>
          </button>
        )}

        <div className="min-w-0 flex-1 space-y-1 text-[11px] text-slate-500">
          {cleanValue && !previewFailed ? (
            <>
              <div className="font-semibold text-slate-800">
                แนบรูปสินค้าเรียบร้อยแล้ว
              </div>
              <p className="leading-relaxed">
                {cleanValue.startsWith('data:')
                  ? 'ระบบย่อขนาดรูปอัตโนมัติเพื่อให้บันทึกในแอปและซิงค์ลง Google Sheet ได้ทันที'
                  : 'แสดงผลจากลิงก์รูปภาพภายนอก'}
              </p>
            </>
          ) : previewFailed ? (
            <>
              <div className="font-semibold text-amber-800">
                โหลดตัวอย่างจากลิงก์นี้ไม่สำเร็จ
              </div>
              <p className="leading-relaxed">
                กรุณาตรวจสอบว่าลิงก์เปิดสิทธิ์การดูสาธารณะ หรือกด &ldquo;อัปโหลดรูป&rdquo; จากเครื่องแทน
              </p>
            </>
          ) : (
            <>
              <div className="font-medium text-slate-700">
                ยังไม่มีรูปภาพตัวอย่างสินค้า
              </div>
              <p className="leading-relaxed">
                กดปุ่ม &ldquo;อัปโหลดรูป&rdquo; จากเครื่อง (รองรับ JPG, PNG, WebP) หรือวางลิงก์รูปจาก Google Drive
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
