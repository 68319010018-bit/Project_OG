"use client";

import React, { useState } from "react";
import { X, Download, Copy, Check, QrCode } from "lucide-react";

interface QrCodeModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  targetUrl: string;
  fileName: string;
  onClose: () => void;
  onCopied?: (msg: string) => void;
}

export default function QrCodeModal({
  isOpen,
  title,
  subtitle,
  targetUrl,
  fileName,
  onClose,
  onCopied,
}: QrCodeModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!isOpen) return null;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&margin=16&format=png&data=${encodeURIComponent(
    targetUrl
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      onCopied?.("คัดลอกลิงก์เรียบร้อยแล้ว");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(qrImageUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${fileName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      onCopied?.(`ดาวน์โหลด ${fileName}.png เรียบร้อย`);
    } catch {
      window.open(qrImageUrl, "_blank");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-2xl overflow-hidden animate-menu-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-cream-200 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-brand-600" />
            <div>
              <h2 className="font-bold text-sm text-stone-900 dark:text-white">
                {title}
              </h2>
              {subtitle && (
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-cream-100 dark:bg-stone-800 flex items-center justify-center active:scale-90 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center space-y-4">
          <div className="p-3 rounded-2xl bg-white border border-cream-200 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrImageUrl}
              alt={title}
              className="w-52 h-52 object-contain"
            />
          </div>

          <div className="w-full px-3 py-2 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-[11px] text-stone-600 dark:text-stone-300 break-all text-center">
            {targetUrl}
          </div>

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              onClick={handleCopy}
              className="py-2.5 px-3 rounded-xl bg-cream-100 dark:bg-stone-800 hover:bg-cream-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>คัดลอกลิงก์</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloading ? "กำลังโหลด..." : "ดาวน์โหลด PNG"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
