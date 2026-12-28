"use client";

import React, { useState } from "react";
import {
  X,
  MapPin,
  Building2,
  Info,
  Navigation,
  Share2,
  Check,
} from "lucide-react";
import { Booth, Category, Invention } from "@/types/database";
import { getWalkingSteps } from "@/data/mockData";

interface InventionDetailModalProps {
  invention: Invention | null;
  category: Category | null;
  booth: Booth | null;
  onClose: () => void;
  onViewOnMap: (boothId: string) => void;
  onCopyLink?: (boothId: string) => void;
}

export default function InventionDetailModal({
  invention,
  category,
  booth,
  onClose,
  onViewOnMap,
  onCopyLink,
}: InventionDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!invention || !category || !booth) return null;

  const steps = getWalkingSteps(booth);

  const handleShareClick = async () => {
    const url = `${window.location.origin}/?booth=${encodeURIComponent(
      booth.booth_id
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onCopyLink?.(booth.booth_id);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#1f1c19] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-cream-200 dark:border-stone-800 overflow-hidden max-h-[90vh] flex flex-col animate-menu-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-cream-200 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: category.color_hex }}
            />
            <h2 className="font-bold text-base text-stone-900 dark:text-stone-100">
              รายละเอียดสิ่งประดิษฐ์
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleShareClick}
              title="คัดลอกลิงก์บูธนี้เพื่อแชร์"
              className="px-2.5 h-8 rounded-full bg-cream-100 dark:bg-stone-800 hover:bg-cream-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold flex items-center gap-1.5 active:scale-90 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>แชร์บูธ</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="w-8 h-8 rounded-full bg-cream-100 dark:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-cream-200 dark:hover:bg-stone-700 active:scale-90 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Image / Placeholder */}
          <div className="w-full h-48 rounded-2xl overflow-hidden bg-cream-100 dark:bg-stone-800/80 border border-cream-200 dark:border-stone-700 flex items-center justify-center">
            {invention.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={invention.image_url}
                alt={invention.invention_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center px-4">
                <div
                  className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-white font-bold text-xl mb-2 shadow-sm"
                  style={{ backgroundColor: category.color_hex }}
                >
                  {booth.booth_id}
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  โซน {booth.zone_code} • {category.icon} {category.category_name}
                </p>
              </div>
            )}
          </div>

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="px-3 py-1 rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: category.color_hex }}
            >
              {category.icon} {category.category_name}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-cream-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-cream-200 dark:border-stone-700">
              โซน {booth.zone_code} • บูธ {booth.booth_id}
            </span>
          </div>

          {/* Title & Team */}
          <div>
            <h3 className="text-xl font-bold text-stone-900 dark:text-white leading-snug">
              {invention.invention_name}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-sm text-stone-600 dark:text-stone-400">
              <Building2 className="w-4 h-4 shrink-0" />
              <span>{invention.team_name || "วิทยาลัยเทคนิคนครศรีธรรมราช"}</span>
            </div>
          </div>

          {/* Description */}
          <div className="rounded-2xl bg-cream-50 dark:bg-stone-900/70 border border-cream-200 dark:border-stone-800 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1.5">
              <Info className="w-3.5 h-3.5" />
              <span>รายละเอียดโดยย่อ</span>
            </div>
            <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              {invention.description ||
                "สิ่งประดิษฐ์เข้าร่วมจัดแสดงในนิทรรศการ อาคาร 107 ปี วิทยาลัยเทคนิคนครศรีธรรมราช"}
            </p>
          </div>

          {/* Step-by-step Walking Directions */}
          <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>วิธีเดินไปยังบูธ {booth.booth_id}</span>
            </div>
            <ol className="space-y-1.5 pl-0.5">
              {steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs text-amber-900/90 dark:text-amber-200/90"
                >
                  <span className="w-4 h-4 rounded-full bg-amber-600/20 dark:bg-amber-400/20 text-amber-900 dark:text-amber-200 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-cream-200 dark:border-stone-800 bg-cream-50/70 dark:bg-[#191614] grid grid-cols-1 sm:grid-cols-12 gap-2">
          <button
            type="button"
            onClick={() => {
              onViewOnMap(booth.booth_id);
              onClose();
            }}
            className="btn-shine sm:col-span-8 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition"
          >
            <MapPin className="w-4 h-4" />
            <span>ดูตำแหน่งบูธ {booth.booth_id} บนแผนผัง</span>
          </button>
          <button
            type="button"
            onClick={handleShareClick}
            className="sm:col-span-4 py-3 px-3 rounded-xl bg-white dark:bg-stone-800 border border-cream-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-semibold text-xs flex items-center justify-center gap-1.5 hover:border-brand-500 active:scale-[0.98] transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>คัดลอกแล้ว</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>คัดลอกลิงก์</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
