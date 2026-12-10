import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Maximize2, X } from 'lucide-react';

interface ProductThumbnailProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  onPreview?: (src: string, alt: string) => void;
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  src,
  alt,
  size = 'sm',
  onPreview,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const sizeClass =
    size === 'lg'
      ? 'h-16 w-16 rounded-lg'
      : size === 'md'
        ? 'h-12 w-12 rounded-lg'
        : 'h-10 w-10 rounded-md';

  const cleanSrc = (src || '').trim();

  if (!cleanSrc || hasError) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border border-slate-200 bg-slate-50 text-slate-300 ${sizeClass}`}
        aria-label={hasError ? 'โหลดรูปภาพไม่สำเร็จ' : 'ยังไม่มีรูปสินค้า'}
      >
        <ImageIcon className={size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'} />
      </div>
    );
  }

  if (onPreview) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPreview(cleanSrc, alt);
        }}
        title="คลิกเพื่อดูรูปสินค้าขนาดใหญ่"
        className={`group relative shrink-0 overflow-hidden border border-slate-200 bg-white transition-colors hover:border-blue-400 ${sizeClass}`}
      >
        <img
          src={cleanSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/35 opacity-0 transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3.5 w-3.5 text-white" />
        </span>
      </button>
    );
  }

  return (
    <div
      className={`shrink-0 overflow-hidden border border-slate-200 bg-white ${sizeClass}`}
    >
      <img
        src={cleanSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
};

interface ImageLightboxModalProps {
  image: { src: string; alt: string } | null;
  onClose: () => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  image,
  onClose,
}) => {
  useEffect(() => {
    if (!image) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`ตัวอย่างรูปสินค้า ${image.alt}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <h3 className="truncate text-sm font-semibold text-slate-900">
            {image.alt}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดหน้าต่างรูปภาพ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex max-h-[75dvh] items-center justify-center bg-slate-100 p-4">
          <img
            src={image.src}
            alt={image.alt}
            referrerPolicy="no-referrer"
            className="max-h-[68dvh] max-w-full rounded-lg border border-slate-200 bg-white object-contain"
          />
        </div>
      </div>
    </div>
  );
};
