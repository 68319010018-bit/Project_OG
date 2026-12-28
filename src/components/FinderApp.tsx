"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Map as MapIcon,
  MapPin,
  Moon,
  Sun,
  SlidersHorizontal,
  ArrowLeft,
  RotateCcw,
  Lock,
  X,
  Check,
  Share2,
  CheckCircle2,
  Dices,
  ArrowUp,
} from "lucide-react";
import BoothMap from "@/components/BoothMap";
import InventionDetailModal from "@/components/InventionDetailModal";
import PwaInstallButton from "@/components/PwaInstallButton";
import CountUp from "@/components/CountUp";
import { fetchAllExhibitionData } from "@/lib/supabase";
import {
  BOOTHS,
  CATEGORIES,
  INITIAL_INVENTIONS,
  getWalkingSteps,
} from "@/data/mockData";
import { Booth, Category, Invention, ZoneCode } from "@/types/database";

const ZONE_META: Record<
  ZoneCode,
  { color_hex: string; bg_light: string; text_dark: string; reg_desk: string }
> = {
  A: {
    color_hex: "#6D5BD0",
    bg_light: "#EAE6FC",
    text_dark: "#4836A8",
    reg_desk: "ฝั่งซ้าย (ลงทะเบียน 1–3)",
  },
  B: {
    color_hex: "#16A3B8",
    bg_light: "#DCF4F8",
    text_dark: "#0E6F7E",
    reg_desk: "ฝั่งซ้าย (ลงทะเบียน 1–3)",
  },
  C: {
    color_hex: "#3B82F6",
    bg_light: "#E0EEFF",
    text_dark: "#1E55B7",
    reg_desk: "ฝั่งซ้าย (ลงทะเบียน 1–3)",
  },
  D: {
    color_hex: "#22A06B",
    bg_light: "#DCF5E8",
    text_dark: "#146B47",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
  E: {
    color_hex: "#C4A000",
    bg_light: "#FBF4CC",
    text_dark: "#856B00",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
  F: {
    color_hex: "#E68A2E",
    bg_light: "#FDEBD6",
    text_dark: "#9F5710",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
  G: {
    color_hex: "#E05A47",
    bg_light: "#FDE4E0",
    text_dark: "#A43323",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
};

const ALL_ZONES: ZoneCode[] = ["A", "B", "C", "D", "E", "F", "G"];

export default function FinderApp() {
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [booths, setBooths] = useState<Booth[]>(BOOTHS);
  const [inventions, setInventions] = useState<Invention[]>(INITIAL_INVENTIONS);
  const [dataSource, setDataSource] = useState<"supabase" | "demo">("demo");
  const [isLoading, setIsLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "ALL">(
    "ALL"
  );
  const [selectedZone, setSelectedZone] = useState<ZoneCode | "ALL">("ALL");
  const [selectedBoothId, setSelectedBoothId] = useState<string | null>(null);

  // Category menu popover state (hidden inside the search bar filter button)
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  // Mobile tab state: "search" | "map"
  const [mobileTab, setMobileTab] = useState<"search" | "map">("search");

  // Detail modal state
  const [detailInvention, setDetailInvention] = useState<Invention | null>(
    null
  );

  // Dark mode state
  const [darkMode, setDarkMode] = useState(false);

  // Random dice spin state & Back-to-top visibility & Left card refs
  const [isRollingDice, setIsRollingDice] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Floating toast state
  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(""), 2800);
  };

  useEffect(() => {
    // Support direct booth deep-link: /?booth=A05
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const boothParam = params.get("booth")?.trim().toUpperCase();
      if (boothParam && BOOTHS.some((b) => b.booth_id === boothParam)) {
        setSelectedBoothId(boothParam);
        setMobileTab("map");
        showToast(`กำลังนำทางไปยังบูธ ${boothParam}`);
      }
    }

    fetchAllExhibitionData()
      .then((res) => {
        setCategories(res.categories);
        setBooths(res.booths);
        setInventions(res.inventions);
        setDataSource(res.source);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  // Show Back-to-Top button when scrolled down
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 280);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close category menu when clicking outside
  useEffect(() => {
    if (!isCategoryMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(e.target as Node)
      ) {
        setIsCategoryMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isCategoryMenuOpen]);

  const categoryMap = useMemo(() => {
    const map: Record<number, Category> = {};
    categories.forEach((c) => {
      map[c.category_id] = c;
    });
    return map;
  }, [categories]);

  const boothMap = useMemo(() => {
    const map: Record<string, Booth> = {};
    booths.forEach((b) => {
      map[b.booth_id] = b;
    });
    return map;
  }, [booths]);

  const zoneCounts = useMemo(() => {
    const counts: Record<ZoneCode, number> = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      E: 0,
      F: 0,
      G: 0,
    };
    booths.forEach((b) => {
      counts[b.zone_code] = (counts[b.zone_code] || 0) + 1;
    });
    return counts;
  }, [booths]);

  const filteredInventions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inventions.filter((inv) => {
      const cat = categoryMap[inv.category_id];
      const booth = boothMap[inv.booth_id];
      if (
        selectedCategoryId !== "ALL" &&
        inv.category_id !== selectedCategoryId
      ) {
        return false;
      }
      if (selectedZone !== "ALL" && booth?.zone_code !== selectedZone) {
        return false;
      }
      if (!q) return true;
      return (
        inv.invention_name.toLowerCase().includes(q) ||
        inv.booth_id.toLowerCase().includes(q) ||
        inv.team_name.toLowerCase().includes(q) ||
        (cat?.category_name.toLowerCase().includes(q) ?? false) ||
        (booth?.zone_code.toLowerCase().includes(q) ?? false)
      );
    });
  }, [inventions, query, selectedCategoryId, selectedZone, categoryMap, boothMap]);

  // Highlight booths belonging to the selected Category on the map
  const highlightedBoothIds = useMemo(() => {
    if (selectedCategoryId === "ALL") return null;
    const set = new Set<string>();
    inventions.forEach((inv) => {
      if (inv.category_id === selectedCategoryId) {
        set.add(inv.booth_id);
      }
    });
    return set;
  }, [inventions, selectedCategoryId]);

  const activeCategoryObj =
    selectedCategoryId !== "ALL" ? categoryMap[selectedCategoryId] || null : null;

  const selectedBooth = selectedBoothId ? boothMap[selectedBoothId] || null : null;
  const selectedBoothZoneMeta = selectedBooth
    ? ZONE_META[selectedBooth.zone_code]
    : ZONE_META.A;
  const selectedBoothInvention = useMemo(
    () =>
      selectedBoothId
        ? inventions.find((i) => i.booth_id === selectedBoothId) || null
        : null,
    [inventions, selectedBoothId]
  );
  const selectedBoothCategory = selectedBoothInvention
    ? categoryMap[selectedBoothInvention.category_id] || null
    : null;
  const selectedBoothSteps = selectedBooth ? getWalkingSteps(selectedBooth) : [];

  const handleSelectCategory = (catId: number | "ALL") => {
    const nextCat = selectedCategoryId === catId ? "ALL" : catId;
    setSelectedCategoryId(nextCat);
    if (nextCat !== "ALL") {
      const c = categoryMap[nextCat];
      if (c) showToast(`กรองหมวดหมู่: ${c.icon} ${c.category_name}`);
      // Clear selected booth if it doesn't belong to the newly selected category
      if (selectedBoothId) {
        const inv = inventions.find((i) => i.booth_id === selectedBoothId);
        if (!inv || inv.category_id !== nextCat) {
          setSelectedBoothId(null);
        }
      }
    }
    setIsCategoryMenuOpen(false);
  };

  const handleSelectZone = (zone: ZoneCode) => {
    const nextZone = selectedZone === zone ? "ALL" : zone;
    setSelectedZone(nextZone);
    // Clear selected booth if it's outside the newly selected zone
    if (nextZone !== "ALL" && selectedBoothId) {
      const b = boothMap[selectedBoothId];
      if (!b || b.zone_code !== nextZone) {
        setSelectedBoothId(null);
      }
    }
  };

  const handleResetFilters = () => {
    setQuery("");
    setSelectedCategoryId("ALL");
    setSelectedZone("ALL");
    setSelectedBoothId(null);
  };

  const handleLocateOnMap = (boothId: string) => {
    const b = boothMap[boothId];
    if (b && selectedZone !== "ALL" && b.zone_code !== selectedZone) {
      setSelectedZone("ALL");
    }
    setSelectedBoothId(boothId);
    setMobileTab("map");
  };

  const handleMapBoothClick = (boothId: string | null) => {
    setSelectedBoothId(boothId);
    if (!boothId) return;
    // Smoothly scroll the matching invention card in the left list into view on Desktop
    const cardEl = cardRefs.current[boothId];
    if (cardEl && window.innerWidth >= 1024) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleRandomBooth = () => {
    if (inventions.length === 0) return;
    setIsRollingDice(true);
    setTimeout(() => setIsRollingDice(false), 480);

    const pool =
      inventions.length > 1
        ? inventions.filter((i) => i.booth_id !== selectedBoothId)
        : inventions;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return;

    setSelectedBoothId(picked.booth_id);
    showToast(`🎲 สุ่มได้บูธ ${picked.booth_id} • ${picked.invention_name}`);
    if (window.innerWidth < 1024) {
      setMobileTab("map");
    } else {
      const cardEl = cardRefs.current[picked.booth_id];
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  };

  const handleCopyBoothLink = async (boothId: string) => {
    const url = `${window.location.origin}/?booth=${encodeURIComponent(boothId)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`คัดลอกลิงก์บูธ ${boothId} แล้ว พร้อมแชร์ใน LINE!`);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 dark:bg-[#151311]">
      {/* ================= HEADER BANNER (Desktop + Mobile Search Tab) ================= */}
      <header
        className={`relative overflow-hidden bg-gradient-to-br from-[#7c1d0f] via-[#9c2a15] to-[#bc3f1d] text-white ${
          mobileTab === "map" ? "hidden lg:block" : "block"
        }`}
      >
        {/* Decorative curved lines & 107 watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
        >
          <svg
            className="absolute right-0 top-0 h-full w-2/3"
            viewBox="0 0 600 220"
            fill="none"
          >
            <circle cx="520" cy="40" r="140" stroke="white" strokeWidth="1" />
            <circle cx="520" cy="40" r="180" stroke="white" strokeWidth="1" />
            <circle cx="520" cy="40" r="220" stroke="white" strokeWidth="1" />
            <circle cx="520" cy="40" r="260" stroke="white" strokeWidth="1" />
          </svg>
          <span className="hidden lg:block absolute right-14 top-1/2 -translate-y-1/2 text-[140px] font-bold tracking-tighter text-white/25 select-none leading-none">
            107
          </span>
        </div>

        <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6 lg:py-6">
          {/* Top identity row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-md overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/college-logo.jpg"
                  alt="ตราวิทยาลัยเทคนิคนครศรีธรรมราช"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase text-amber-200/90">
                  INVENTION BOOTH FINDER
                </p>
                <p className="text-xs sm:text-sm font-medium text-white/95">
                  นิทรรศการสิ่งประดิษฐ์
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <PwaInstallButton />
              <Link
                href="/admin"
                aria-label="ผู้ดูแลระบบ"
                title="ผู้ดูแลระบบ"
                className="lg:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 text-white/60 hover:text-white flex items-center justify-center active:scale-90 transition-all duration-150"
              >
                <Lock className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="สลับโหมดกลางวัน/กลางคืน"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center active:scale-90 transition-all duration-150"
              >
                {darkMode ? (
                  <Sun
                    key="sun"
                    className="w-4 h-4 text-amber-200 animate-theme-spin"
                  />
                ) : (
                  <Moon
                    key="moon"
                    className="w-4 h-4 text-white animate-theme-spin"
                  />
                )}
              </button>
            </div>
          </div>

          {/* Title & Stats with Count-Up */}
          <div className="mt-5 lg:mt-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                ค้นหาสิ่งประดิษฐ์
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-amber-100/90">
                อาคาร 107 ปี • วิทยาลัยเทคนิคนครศรีธรรมราช
              </p>
            </div>

            <div className="flex items-center divide-x divide-white/25 lg:mr-36">
              <div className="pr-4 lg:pr-6">
                <CountUp
                  value={booths.length}
                  className="text-lg lg:text-2xl font-bold text-amber-200"
                />
                <span className="ml-1.5 lg:ml-0 lg:block text-xs text-white/85">
                  บูธ
                </span>
              </div>
              <div className="px-4 lg:px-6">
                <CountUp
                  value={categories.length}
                  className="text-lg lg:text-2xl font-bold text-amber-200"
                />
                <span className="ml-1.5 lg:ml-0 lg:block text-xs text-white/85">
                  หมวดหมู่
                </span>
              </div>
              <div className="pl-4 lg:pl-6">
                <CountUp
                  value={7}
                  className="text-lg lg:text-2xl font-bold text-amber-200"
                />
                <span className="ml-1.5 lg:ml-0 lg:block text-xs text-white/85">
                  โซน
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ================= MOBILE MAP TOP BAR ================= */}
      {mobileTab === "map" && (
        <div className="lg:hidden sticky top-0 z-20 bg-cream-50/95 dark:bg-[#1c1916]/95 backdrop-blur border-b border-cream-200 dark:border-stone-800 px-4 py-3 flex items-center justify-between animate-fade-slide-up">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileTab("search")}
              aria-label="กลับไปหน้าค้นหา"
              className="w-9 h-9 rounded-full bg-brand-50 dark:bg-stone-800 text-brand-700 dark:text-amber-300 flex items-center justify-center active:scale-90 transition-transform"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-bold text-base text-stone-900 dark:text-white leading-tight">
                แผนผังบูธ
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                อาคาร 107 ปี
              </p>
            </div>
          </div>

          <div className="w-9 h-9 rounded-full overflow-hidden border border-cream-200 dark:border-stone-700 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/college-logo.jpg"
              alt="ตราวิทยาลัย"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT ================= */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6 pb-24 lg:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ---------- LEFT COLUMN: Search + Hidden Category Menu, Zones, Invention List ---------- */}
          <section
            className={`lg:col-span-4 space-y-4 ${
              mobileTab === "map"
                ? "hidden lg:block"
                : "block animate-fade-slide-up"
            }`}
          >
            {/* Search Input + Hidden Category Filter Menu */}
            <div ref={categoryMenuRef} className="-mt-9 lg:mt-0 relative z-30">
              <div className="flex items-center gap-2 bg-white dark:bg-[#221f1c] rounded-2xl p-2 shadow-md lg:shadow-sm border border-cream-200 dark:border-stone-800 focus-within:border-brand-500 transition-colors">
                <Search className="w-4 h-4 ml-2 text-stone-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ค้นหาชื่อสิ่งประดิษฐ์หรือรหัสบูธ"
                  className="w-full bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none py-1.5"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="ล้างคำค้นหา"
                    className="w-7 h-7 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 flex items-center justify-center active:scale-90 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsCategoryMenuOpen((open) => !open)}
                  aria-label="เลือกหมวดหมู่สิ่งประดิษฐ์"
                  title="กรองตามหมวดหมู่สิ่งประดิษฐ์"
                  className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 active:scale-90 transition-all duration-200 ${
                    isCategoryMenuOpen || selectedCategoryId !== "ALL"
                      ? "bg-brand-600 text-white shadow-sm"
                      : "bg-brand-50 dark:bg-stone-800 text-brand-600 dark:text-amber-300 hover:bg-brand-100 dark:hover:bg-stone-700"
                  }`}
                >
                  <SlidersHorizontal
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isCategoryMenuOpen ? "rotate-90" : "rotate-0"
                    }`}
                  />
                  {selectedCategoryId !== "ALL" && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-300 ring-2 ring-white dark:ring-[#221f1c]" />
                  )}
                </button>
              </div>

              {/* Hidden Category Menu Popover */}
              {isCategoryMenuOpen && (
                <div className="absolute left-0 right-0 mt-2.5 z-40 rounded-3xl bg-white dark:bg-[#231d19] border border-cream-200 dark:border-[#3c312b] shadow-2xl p-4 sm:p-5 animate-menu-pop">
                  <div className="flex items-start justify-between gap-2 mb-3.5">
                    <div>
                      <h3 className="text-base font-bold text-stone-900 dark:text-white">
                        หมวดหมู่สิ่งประดิษฐ์
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        {categories.length} หมวดหมู่ในนิทรรศการ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCategoryMenuOpen(false)}
                      aria-label="ปิดเมนูหมวดหมู่"
                      className="w-8 h-8 rounded-xl bg-cream-100 dark:bg-[#322924] text-stone-600 dark:text-stone-300 hover:bg-cream-200 dark:hover:bg-[#3f342e] flex items-center justify-center active:scale-90 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategoryId("ALL");
                        setIsCategoryMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between border transition-all duration-150 hover:translate-x-0.5 active:scale-[0.98] ${
                        selectedCategoryId === "ALL"
                          ? "bg-brand-50 dark:bg-[#3d251b] border-brand-200 dark:border-brand-700/60 text-brand-700 dark:text-amber-200"
                          : "bg-cream-50/70 dark:bg-[#1c1714] border-cream-200 dark:border-[#352b25] text-stone-700 dark:text-stone-300 hover:border-brand-400"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="text-sm">✨</span>
                        <span>ทั้งหมด (ทุกหมวดหมู่)</span>
                      </span>
                      {selectedCategoryId === "ALL" && (
                        <Check className="w-4 h-4 shrink-0" />
                      )}
                    </button>

                    {categories.map((cat) => {
                      const isActive = selectedCategoryId === cat.category_id;
                      return (
                        <button
                          key={cat.category_id}
                          type="button"
                          onClick={() => handleSelectCategory(cat.category_id)}
                          className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs font-medium flex items-center justify-between border transition-all duration-150 hover:translate-x-1 active:scale-[0.98] ${
                            isActive
                              ? "bg-brand-50 dark:bg-[#3d251b] border-brand-300 dark:border-brand-600/70 text-stone-900 dark:text-white font-semibold shadow-sm"
                              : "bg-white dark:bg-[#1d1815] border-cream-200 dark:border-[#352b25] text-stone-700 dark:text-stone-200 hover:border-stone-400 dark:hover:border-stone-500"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color_hex }}
                            />
                            <span className="text-sm shrink-0">{cat.icon}</span>
                            <span className="truncate">{cat.category_name}</span>
                          </span>
                          {isActive && (
                            <Check
                              className="w-4 h-4 shrink-0"
                              style={{ color: cat.color_hex }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Active Category Chip */}
            {activeCategoryObj && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-[#221f1c] border border-cream-200 dark:border-stone-800 shadow-sm animate-fade-slide-up">
                <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-stone-800 dark:text-stone-100">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeCategoryObj.color_hex }}
                  />
                  <span>{activeCategoryObj.icon}</span>
                  <span className="truncate">{activeCategoryObj.category_name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId("ALL")}
                  className="text-[11px] font-semibold text-brand-600 dark:text-amber-300 hover:underline flex items-center gap-1 shrink-0 active:scale-95 transition"
                >
                  <X className="w-3.5 h-3.5" />
                  ล้าง
                </button>
              </div>
            )}

            {/* Zone Filter Pills */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  โซนจัดแสดง
                </p>
                {(query ||
                  selectedCategoryId !== "ALL" ||
                  selectedZone !== "ALL") && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 dark:text-amber-300 hover:underline active:scale-95 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    รีเซ็ตทั้งหมด
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_ZONES.map((zone) => {
                  const meta = ZONE_META[zone];
                  const active = selectedZone === zone;
                  return (
                    <button
                      key={zone}
                      type="button"
                      onClick={() => handleSelectZone(zone)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 active:scale-90 border ${
                        active
                          ? "ring-2 ring-offset-1 dark:ring-offset-[#151311] shadow-sm scale-105"
                          : "opacity-90 hover:opacity-100 hover:-translate-y-0.5"
                      }`}
                      style={{
                        backgroundColor: active ? meta.color_hex : meta.bg_light,
                        color: active ? "#ffffff" : meta.text_dark,
                        borderColor: active ? meta.color_hex : "transparent",
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: active ? "#ffffff" : meta.color_hex,
                        }}
                      />
                      <span>{zone}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Invention List (with Skeleton Loading + Staggered Reveal) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                    สำรวจสิ่งประดิษฐ์
                  </h2>
                  <button
                    type="button"
                    onClick={handleRandomBooth}
                    title="สุ่มแนะนำสิ่งประดิษฐ์น่าสนใจ"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 dark:bg-stone-800 hover:bg-brand-100 dark:hover:bg-stone-700 text-brand-700 dark:text-amber-300 border border-brand-200/70 dark:border-stone-700 text-[11px] font-semibold active:scale-90 transition"
                  >
                    <Dices
                      className={`w-3.5 h-3.5 ${
                        isRollingDice ? "animate-dice-roll" : ""
                      }`}
                    />
                    <span>สุ่มบูธ</span>
                  </button>
                </div>
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  {isLoading
                    ? "กำลังโหลด..."
                    : dataSource === "demo"
                    ? `ข้อมูลตัวอย่าง (${filteredInventions.length})`
                    : `ทั้งหมด ${filteredInventions.length} รายการ`}
                </span>
              </div>

              {isLoading ? (
                <div className="space-y-2.5">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="flex items-center gap-3 bg-white dark:bg-[#221f1c] rounded-2xl p-3 border border-cream-200 dark:border-stone-800"
                    >
                      <div className="w-12 h-11 rounded-xl animate-shimmer shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-3/4 rounded-md animate-shimmer" />
                        <div className="h-2.5 w-1/2 rounded-md animate-shimmer" />
                      </div>
                      <div className="w-9 h-9 rounded-xl animate-shimmer shrink-0" />
                    </div>
                  ))}
                </div>
              ) : filteredInventions.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#221f1c] border border-cream-200 dark:border-stone-800 p-6 text-center space-y-3 animate-fade-slide-up">
                  <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                    ไม่พบสิ่งประดิษฐ์ที่ค้นหา
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    ลองค้นหาด้วยชื่ออื่น หรือกดดูรายการทั้งหมด
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold active:scale-95 transition"
                  >
                    ดูสิ่งประดิษฐ์ทั้งหมด
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 lg:max-h-[480px] lg:overflow-y-auto lg:pr-1">
                  {filteredInventions.map((inv, idx) => {
                    const cat = categoryMap[inv.category_id] || categories[0];
                    const booth = boothMap[inv.booth_id];
                    const zoneMeta = booth
                      ? ZONE_META[booth.zone_code]
                      : ZONE_META.A;
                    const isSelected = inv.booth_id === selectedBoothId;
                    return (
                      <div
                        key={inv.invention_id}
                        ref={(el) => {
                          cardRefs.current[inv.booth_id] = el;
                        }}
                        style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                        onClick={() => {
                          setSelectedBoothId(inv.booth_id);
                          setDetailInvention(inv);
                        }}
                        className={`group relative flex items-center justify-between gap-3 bg-white dark:bg-[#221f1c] rounded-2xl p-3 border cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] shadow-sm hover:shadow-md animate-fade-slide-up ${
                          isSelected
                            ? "border-brand-500 ring-2 ring-brand-500/25"
                            : "border-cream-200 dark:border-stone-800"
                        }`}
                      >
                        <span
                          className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full transition-all duration-200 group-hover:w-1.5"
                          style={{ backgroundColor: zoneMeta.color_hex }}
                        />

                        <div className="flex items-center gap-3 pl-1.5 min-w-0">
                          <div
                            className="w-12 h-11 rounded-xl flex items-center justify-center text-xs font-bold shrink-0"
                            style={{
                              backgroundColor: zoneMeta.bg_light,
                              color: zoneMeta.text_dark,
                            }}
                          >
                            {inv.booth_id}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                              {inv.invention_name}
                            </h3>
                            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                              {cat.icon} {cat.category_name} • โซน{" "}
                              {booth?.zone_code || cat.zone_code}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLocateOnMap(inv.booth_id);
                          }}
                          title={`ดูตำแหน่งบูธ ${inv.booth_id} บนแผนผัง`}
                          className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-600 dark:text-amber-300 hover:bg-brand-600 hover:text-white flex items-center justify-center shrink-0 active:scale-90 transition-all duration-150"
                        >
                          <MapPin className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* ---------- CENTER + RIGHT: Interactive Map & Zone Summary ---------- */}
          <section
            className={`lg:col-span-8 bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-sm p-4 sm:p-5 ${
              mobileTab === "search"
                ? "hidden lg:block"
                : "block animate-fade-slide-up"
            }`}
          >
            {/* Map Header */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white">
                  แผนผังบูธจัดแสดง
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  อาคาร 107 ปี • แตะบูธเพื่อดูตำแหน่งและเส้นทางเดิน
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-amber-300 border border-brand-200/70 dark:border-brand-800">
                {booths.length} บูธ
              </span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Interactive Map SVG */}
              <div className="xl:col-span-8 space-y-3">
                <BoothMap
                  booths={booths}
                  categories={categories}
                  inventions={inventions}
                  selectedBoothId={selectedBoothId}
                  activeZone={selectedZone}
                  highlightedBoothIds={highlightedBoothIds}
                  onSelectBooth={handleMapBoothClick}
                />

                {/* Mobile Legend strip */}
                <div className="flex xl:hidden flex-wrap items-center justify-center gap-1.5 pt-1">
                  {ALL_ZONES.map((zone) => {
                    const meta = ZONE_META[zone];
                    return (
                      <button
                        key={zone}
                        type="button"
                        onClick={() => handleSelectZone(zone)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 active:scale-90 transition"
                        style={{
                          backgroundColor: meta.bg_light,
                          color: meta.text_dark,
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: meta.color_hex }}
                        />
                        {zone}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Sidebar (Desktop Zone List + Selected Booth Details) */}
              <div className="xl:col-span-4 space-y-4">
                <div className="hidden xl:block rounded-2xl bg-cream-50 dark:bg-[#1a1715] border border-cream-200 dark:border-stone-800 p-4">
                  <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200 mb-3">
                    โซนจัดแสดง
                  </h3>
                  <div className="space-y-1.5">
                    {ALL_ZONES.map((zone) => {
                      const meta = ZONE_META[zone];
                      const active = selectedZone === zone;
                      return (
                        <button
                          key={zone}
                          type="button"
                          onClick={() => handleSelectZone(zone)}
                          className={`w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg transition-all duration-150 hover:translate-x-0.5 active:scale-[0.98] ${
                            active
                              ? "bg-white dark:bg-stone-800 shadow-sm font-bold"
                              : "hover:bg-white/70 dark:hover:bg-stone-800/50"
                          }`}
                        >
                          <span className="flex items-center gap-2 text-stone-700 dark:text-stone-200">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: meta.color_hex }}
                            />
                            โซน {zone}
                          </span>
                          <span className="text-stone-500 dark:text-stone-400 font-medium">
                            {zoneCounts[zone]} บูธ
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Booth Info Card (or clean prompt when none selected) */}
                {selectedBooth ? (
                  <div
                    key={selectedBooth.booth_id}
                    className="rounded-2xl bg-cream-50 dark:bg-[#1a1715] border border-cream-200 dark:border-stone-800 p-4 space-y-3 animate-fade-slide-up"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-stone-500 dark:text-stone-400">
                        บูธที่เลือก
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyBoothLink(selectedBooth.booth_id)
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 dark:text-amber-300 hover:underline active:scale-95 transition"
                          title="คัดลอกลิงก์บูธนี้"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>แชร์ลิงก์</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedBoothId(null)}
                          className="w-5 h-5 rounded-md bg-cream-200/70 dark:bg-stone-800 text-stone-500 hover:text-stone-900 dark:hover:text-white flex items-center justify-center active:scale-90 transition"
                          title="ยกเลิกการเลือกบูธ"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0"
                        style={{
                          backgroundColor: selectedBoothZoneMeta.color_hex,
                        }}
                      >
                        {selectedBooth.booth_id}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-stone-900 dark:text-white truncate">
                          {selectedBoothInvention
                            ? selectedBoothInvention.invention_name
                            : `บูธจัดแสดง ${selectedBooth.booth_id}`}
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                          โซน {selectedBooth.zone_code}
                          {selectedBoothCategory
                            ? ` • ${selectedBoothCategory.icon} ${selectedBoothCategory.category_name}`
                            : " • ยังไม่มีข้อมูลสิ่งประดิษฐ์"}
                        </p>
                      </div>
                    </div>

                    {/* Step-by-step walking directions box (1 -> 2 -> 3) */}
                    <div
                      className="rounded-xl p-3 space-y-2"
                      style={{
                        backgroundColor: darkMode
                          ? "rgba(109, 91, 208, 0.14)"
                          : selectedBoothZoneMeta.bg_light,
                      }}
                    >
                      <div
                        className="flex items-center gap-1.5 text-xs font-bold"
                        style={{
                          color: darkMode
                            ? "#E5DEFF"
                            : selectedBoothZoneMeta.text_dark,
                        }}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>วิธีเดินไปยัง {selectedBooth.booth_id}</span>
                      </div>
                      <ol className="space-y-1.5">
                        {selectedBoothSteps.map((step, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs leading-snug"
                            style={{
                              color: darkMode
                                ? "#D6D1E8"
                                : selectedBoothZoneMeta.text_dark,
                            }}
                          >
                            <span
                              className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 text-white"
                              style={{
                                backgroundColor: selectedBoothZoneMeta.color_hex,
                              }}
                            >
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                      <p className="text-[11px] opacity-75 pt-0.5 text-stone-600 dark:text-stone-400">
                        {selectedBoothZoneMeta.reg_desk}
                      </p>
                    </div>

                    {selectedBoothInvention && (
                      <button
                        type="button"
                        onClick={() => setDetailInvention(selectedBoothInvention)}
                        className="w-full py-2.5 rounded-xl bg-white dark:bg-stone-800 border border-cream-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-brand-500 active:scale-[0.98] transition-all"
                      >
                        ดูรายละเอียดสิ่งประดิษฐ์เพิ่มเติม
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-cream-50 dark:bg-[#1a1715] border border-dashed border-cream-200 dark:border-stone-700 p-5 text-center space-y-2">
                    <div className="w-10 h-10 mx-auto rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-600 dark:text-amber-300 flex items-center justify-center">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-stone-700 dark:text-stone-200">
                      ยังไม่ได้เลือกบูธ
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      แตะที่บูธใดก็ได้บนแผนผัง หรือกดรายการทางซ้าย เพื่อดูตำแหน่งและเส้นทางเดิน
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* ================= DESKTOP FOOTER ================= */}
      <footer className="hidden lg:block border-t border-cream-200 dark:border-stone-800 bg-cream-50/80 dark:bg-[#1a1715]">
        <div className="max-w-[1400px] mx-auto px-8 py-4 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
          <span>วิทยาลัยเทคนิคนครศรีธรรมราช • อาคาร 107 ปี</span>
          <div className="flex items-center gap-3">
            <span className="tracking-widest uppercase text-[11px]">
              EXHIBITION WAYFINDING
            </span>
            <Link
              href="/admin"
              aria-label="ผู้ดูแลระบบ"
              title="ผู้ดูแลระบบ"
              className="p-1.5 rounded-lg text-stone-400/60 hover:text-brand-600 dark:hover:text-amber-300 hover:bg-cream-200/60 dark:hover:bg-stone-800 active:scale-90 transition"
            >
              <Lock className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </footer>

      {/* ================= MOBILE BOTTOM NAVIGATION (Sliding Active Pill) ================= */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1c1916]/95 backdrop-blur border-t border-cream-200 dark:border-stone-800 px-4 py-2">
        <div className="relative grid grid-cols-2 max-w-md mx-auto p-1 rounded-2xl bg-cream-100/80 dark:bg-stone-900/80">
          {/* Sliding pill indicator */}
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl bg-white dark:bg-brand-900/60 shadow-sm transition-transform duration-200 ease-out"
            style={{
              transform:
                mobileTab === "search" ? "translateX(0%)" : "translateX(100%)",
            }}
          />
          <button
            type="button"
            onClick={() => setMobileTab("search")}
            className={`relative z-10 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-colors ${
              mobileTab === "search"
                ? "text-brand-700 dark:text-amber-200"
                : "text-stone-500 dark:text-stone-400"
            }`}
          >
            <Search className="w-4 h-4" />
            <span>ค้นหา</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("map")}
            className={`relative z-10 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-colors ${
              mobileTab === "map"
                ? "text-brand-700 dark:text-amber-200"
                : "text-stone-500 dark:text-stone-400"
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>แผนผัง</span>
          </button>
        </div>
      </nav>

      {/* ================= BACK TO TOP BUTTON ================= */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="กลับขึ้นด้านบน"
          title="กลับขึ้นด้านบน"
          className="fixed bottom-20 lg:bottom-6 left-4 z-40 w-10 h-10 rounded-full bg-brand-600 hover:bg-brand-700 text-white shadow-lg flex items-center justify-center active:scale-90 transition animate-toast-pop"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* ================= FLOATING TOAST NOTIFICATION ================= */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-xs sm:max-w-sm rounded-2xl bg-stone-900/95 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-3 text-xs font-semibold shadow-xl flex items-center gap-2 animate-toast-pop">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ================= DETAIL MODAL ================= */}
      <InventionDetailModal
        invention={detailInvention}
        category={
          detailInvention ? categoryMap[detailInvention.category_id] || null : null
        }
        booth={detailInvention ? boothMap[detailInvention.booth_id] || null : null}
        onClose={() => setDetailInvention(null)}
        onViewOnMap={handleLocateOnMap}
        onCopyLink={(bId) =>
          showToast(`คัดลอกลิงก์บูธ ${bId} แล้ว พร้อมแชร์ใน LINE!`)
        }
      />
    </div>
  );
}
