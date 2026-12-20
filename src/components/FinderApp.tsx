"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import BoothMap from "@/components/BoothMap";
import InventionDetailModal from "@/components/InventionDetailModal";
import PwaInstallButton from "@/components/PwaInstallButton";
import { fetchAllExhibitionData } from "@/lib/supabase";
import { BOOTHS, CATEGORIES, INITIAL_INVENTIONS } from "@/data/mockData";
import { Booth, Category, Invention, ZoneCode } from "@/types/database";

export default function FinderApp() {
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [booths, setBooths] = useState<Booth[]>(BOOTHS);
  const [inventions, setInventions] = useState<Invention[]>(INITIAL_INVENTIONS);
  const [dataSource, setDataSource] = useState<"supabase" | "demo">("demo");

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "ALL">(
    "ALL"
  );
  const [selectedZone, setSelectedZone] = useState<ZoneCode | "ALL">("ALL");
  const [selectedBoothId, setSelectedBoothId] = useState<string>("A05");

  // Mobile tab state: "search" | "map"
  const [mobileTab, setMobileTab] = useState<"search" | "map">("search");

  // Detail modal state
  const [detailInvention, setDetailInvention] = useState<Invention | null>(
    null
  );

  // Dark mode state
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    fetchAllExhibitionData().then((res) => {
      setCategories(res.categories);
      setBooths(res.booths);
      setInventions(res.inventions);
      setDataSource(res.source);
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
      if (selectedCategoryId !== "ALL" && inv.category_id !== selectedCategoryId) {
        return false;
      }
      if (selectedZone !== "ALL" && cat?.zone_code !== selectedZone) {
        return false;
      }
      if (!q) return true;
      return (
        inv.invention_name.toLowerCase().includes(q) ||
        inv.booth_id.toLowerCase().includes(q) ||
        inv.team_name.toLowerCase().includes(q) ||
        (cat?.category_name.toLowerCase().includes(q) ?? false) ||
        (cat?.zone_code.toLowerCase().includes(q) ?? false)
      );
    });
  }, [inventions, query, selectedCategoryId, selectedZone, categoryMap]);

  const selectedBooth = boothMap[selectedBoothId] || booths[0];
  const selectedBoothCategory = selectedBooth
    ? categoryMap[selectedBooth.category_id]
    : categories[0];
  const selectedBoothInvention = useMemo(
    () => inventions.find((i) => i.booth_id === selectedBoothId) || null,
    [inventions, selectedBoothId]
  );

  const handleSelectCategory = (catId: number | "ALL") => {
    setSelectedCategoryId(catId);
    if (catId === "ALL") {
      setSelectedZone("ALL");
    } else {
      const cat = categoryMap[catId];
      if (cat) setSelectedZone(cat.zone_code);
    }
  };

  const handleSelectZone = (zone: ZoneCode) => {
    if (selectedZone === zone) {
      setSelectedZone("ALL");
      setSelectedCategoryId("ALL");
    } else {
      setSelectedZone(zone);
      const cat = categories.find((c) => c.zone_code === zone);
      setSelectedCategoryId(cat ? cat.category_id : "ALL");
    }
  };

  const handleResetFilters = () => {
    setQuery("");
    setSelectedCategoryId("ALL");
    setSelectedZone("ALL");
  };

  const handleLocateOnMap = (boothId: string) => {
    setSelectedBoothId(boothId);
    setMobileTab("map");
  };

  const handleMapBoothClick = (boothId: string) => {
    setSelectedBoothId(boothId);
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
                className="lg:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 text-white/60 hover:text-white flex items-center justify-center transition"
              >
                <Lock className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="สลับโหมดกลางวัน/กลางคืน"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-200" />
                ) : (
                  <Moon className="w-4 h-4 text-white" />
                )}
              </button>
            </div>
          </div>

          {/* Title & Stats */}
          <div className="mt-5 lg:mt-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                ค้นหาสิ่งประดิษฐ์
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-amber-100/90">
                อาคาร 107 ปี • วิทยาลัยเทคนิคนครศรีธรรมราช
              </p>
            </div>

            {/* Stats */}
            <div className="flex items-center divide-x divide-white/25 lg:mr-36">
              <div className="pr-4 lg:pr-6">
                <span className="text-lg lg:text-2xl font-bold text-amber-200">
                  {booths.length}
                </span>
                <span className="ml-1.5 lg:ml-0 lg:block text-xs text-white/85">
                  บูธ
                </span>
              </div>
              <div className="px-4 lg:px-6">
                <span className="text-lg lg:text-2xl font-bold text-amber-200">
                  {categories.length}
                </span>
                <span className="ml-1.5 lg:ml-0 lg:block text-xs text-white/85">
                  ประเภท
                </span>
              </div>
              <div className="pl-4 lg:pl-6">
                <span className="text-lg lg:text-2xl font-bold text-amber-200">
                  7
                </span>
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
        <div className="lg:hidden sticky top-0 z-20 bg-cream-50/95 dark:bg-[#1c1916]/95 backdrop-blur border-b border-cream-200 dark:border-stone-800 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileTab("search")}
              aria-label="กลับไปหน้าค้นหา"
              className="w-9 h-9 rounded-full bg-brand-50 dark:bg-stone-800 text-brand-700 dark:text-amber-300 flex items-center justify-center"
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
          {/* ---------- LEFT COLUMN: Search, Filters, Invention List ---------- */}
          <section
            className={`lg:col-span-4 space-y-4 ${
              mobileTab === "map" ? "hidden lg:block" : "block"
            }`}
          >
            {/* Search Input */}
            <div className="-mt-9 lg:mt-0 relative z-10 flex items-center gap-2 bg-white dark:bg-[#221f1c] rounded-2xl p-2 shadow-md lg:shadow-sm border border-cream-200 dark:border-stone-800">
              <Search className="w-4 h-4 ml-2 text-stone-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อสิ่งประดิษฐ์หรือรหัสบูธ"
                className="w-full bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none py-1.5"
              />
              {(query || selectedCategoryId !== "ALL" || selectedZone !== "ALL") ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="ล้างตัวกรอง"
                  className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-700 dark:text-amber-300 flex items-center justify-center shrink-0 hover:bg-brand-100 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-700 dark:text-stone-300">
                ประเภทสิ่งประดิษฐ์
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectCategory("ALL")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                    selectedCategoryId === "ALL"
                      ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                      : "bg-white dark:bg-[#221f1c] text-stone-700 dark:text-stone-300 border-cream-200 dark:border-stone-700 hover:border-brand-500"
                  }`}
                >
                  ทั้งหมด
                </button>
                {categories.map((cat) => {
                  const active = selectedCategoryId === cat.category_id;
                  return (
                    <button
                      key={cat.category_id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.category_id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition border ${
                        active
                          ? "text-white border-transparent shadow-sm"
                          : "bg-white dark:bg-[#221f1c] text-stone-700 dark:text-stone-300 border-cream-200 dark:border-stone-700 hover:border-stone-400"
                      }`}
                      style={active ? { backgroundColor: cat.color_hex } : undefined}
                    >
                      {cat.short_name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Zone Filter Pills */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-700 dark:text-stone-300">
                โซนจัดแสดง
              </p>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const active = selectedZone === cat.zone_code;
                  return (
                    <button
                      key={cat.zone_code}
                      type="button"
                      onClick={() => handleSelectZone(cat.zone_code)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition border ${
                        active
                          ? "ring-2 ring-offset-1 dark:ring-offset-[#151311] shadow-sm"
                          : "opacity-90 hover:opacity-100"
                      }`}
                      style={{
                        backgroundColor: active ? cat.color_hex : cat.bg_light,
                        color: active ? "#ffffff" : cat.text_dark,
                        borderColor: active ? cat.color_hex : "transparent",
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: active ? "#ffffff" : cat.color_hex,
                        }}
                      />
                      <span>{cat.zone_code}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Invention List */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                  สำรวจสิ่งประดิษฐ์
                </h2>
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  {dataSource === "demo"
                    ? `ข้อมูลตัวอย่าง (${filteredInventions.length})`
                    : `ทั้งหมด ${filteredInventions.length} รายการ`}
                </span>
              </div>

              {filteredInventions.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#221f1c] border border-cream-200 dark:border-stone-800 p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                    ไม่พบสิ่งประดิษฐ์ที่ค้นหา
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    ลองค้นหาด้วยชื่ออื่น หรือกดดูรายการทั้งหมด
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                  >
                    ดูสิ่งประดิษฐ์ทั้งหมด
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 lg:max-h-[430px] lg:overflow-y-auto lg:pr-1">
                  {filteredInventions.map((inv) => {
                    const cat = categoryMap[inv.category_id] || categories[0];
                    const isSelected = inv.booth_id === selectedBoothId;
                    return (
                      <div
                        key={inv.invention_id}
                        onClick={() => {
                          setSelectedBoothId(inv.booth_id);
                          setDetailInvention(inv);
                        }}
                        className={`group relative flex items-center justify-between gap-3 bg-white dark:bg-[#221f1c] rounded-2xl p-3 border cursor-pointer transition shadow-sm hover:shadow-md ${
                          isSelected
                            ? "border-brand-500 ring-1 ring-brand-500/30"
                            : "border-cream-200 dark:border-stone-800"
                        }`}
                      >
                        {/* Colored left accent bar */}
                        <span
                          className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full"
                          style={{ backgroundColor: cat.color_hex }}
                        />

                        <div className="flex items-center gap-3 pl-1.5 min-w-0">
                          <div
                            className="w-12 h-11 rounded-xl flex items-center justify-center text-xs font-bold shrink-0"
                            style={{
                              backgroundColor: cat.bg_light,
                              color: cat.text_dark,
                            }}
                          >
                            {inv.booth_id}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                              {inv.invention_name}
                            </h3>
                            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                              {cat.short_name} • โซน {cat.zone_code}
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
                          className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-600 dark:text-amber-300 hover:bg-brand-600 hover:text-white flex items-center justify-center shrink-0 transition"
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
              mobileTab === "search" ? "hidden lg:block" : "block"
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
                  selectedBoothId={selectedBoothId}
                  activeZone={selectedZone}
                  onSelectBooth={handleMapBoothClick}
                />

                {/* Mobile Legend strip */}
                <div className="flex xl:hidden flex-wrap items-center justify-center gap-1.5 pt-1">
                  {categories.map((cat) => (
                    <button
                      key={cat.zone_code}
                      type="button"
                      onClick={() => handleSelectZone(cat.zone_code)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1"
                      style={{
                        backgroundColor: cat.bg_light,
                        color: cat.text_dark,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cat.color_hex }}
                      />
                      {cat.zone_code}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Sidebar (Desktop Zone List + Selected Booth Details) */}
              <div className="xl:col-span-4 space-y-4">
                {/* Zone breakdown card (Desktop) */}
                <div className="hidden xl:block rounded-2xl bg-cream-50 dark:bg-[#1a1715] border border-cream-200 dark:border-stone-800 p-4">
                  <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200 mb-3">
                    โซนจัดแสดง
                  </h3>
                  <div className="space-y-2">
                    {categories.map((cat) => {
                      const active = selectedZone === cat.zone_code;
                      return (
                        <button
                          key={cat.zone_code}
                          type="button"
                          onClick={() => handleSelectZone(cat.zone_code)}
                          className={`w-full flex items-center justify-between text-xs px-2 py-1.5 rounded-lg transition ${
                            active
                              ? "bg-white dark:bg-stone-800 shadow-sm font-bold"
                              : "hover:bg-white/70 dark:hover:bg-stone-800/50"
                          }`}
                        >
                          <span className="flex items-center gap-2 text-stone-700 dark:text-stone-200">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: cat.color_hex }}
                            />
                            โซน {cat.zone_code}
                          </span>
                          <span className="text-stone-500 dark:text-stone-400 font-medium">
                            {zoneCounts[cat.zone_code]} บูธ
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Booth Info Card */}
                {selectedBooth && selectedBoothCategory && (
                  <div className="rounded-2xl bg-cream-50 dark:bg-[#1a1715] border border-cream-200 dark:border-stone-800 p-4 space-y-3">
                    <p className="text-xs font-bold text-stone-500 dark:text-stone-400">
                      บูธที่เลือก
                    </p>

                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0"
                        style={{
                          backgroundColor: selectedBoothCategory.color_hex,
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
                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                          โซน {selectedBoothCategory.zone_code} •{" "}
                          {selectedBoothCategory.short_name}
                        </p>
                      </div>
                    </div>

                    {/* Walking directions box */}
                    <div
                      className="rounded-xl p-3 space-y-1.5"
                      style={{
                        backgroundColor: darkMode
                          ? "rgba(109, 91, 208, 0.14)"
                          : selectedBoothCategory.bg_light,
                      }}
                    >
                      <div
                        className="flex items-center gap-1.5 text-xs font-bold"
                        style={{
                          color: darkMode
                            ? "#E5DEFF"
                            : selectedBoothCategory.text_dark,
                        }}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>จากทางเข้าไปยัง {selectedBooth.booth_id}</span>
                      </div>
                      <p
                        className="text-xs leading-relaxed"
                        style={{
                          color: darkMode
                            ? "#D6D1E8"
                            : selectedBoothCategory.text_dark,
                        }}
                      >
                        {selectedBooth.direction_hint}
                      </p>
                      <p className="text-[11px] opacity-75 pt-1 text-stone-600 dark:text-stone-400">
                        เส้นประแสดงเส้นทางบนแผนผัง • {selectedBoothCategory.reg_desk}
                      </p>
                    </div>

                    {selectedBoothInvention && (
                      <button
                        type="button"
                        onClick={() => setDetailInvention(selectedBoothInvention)}
                        className="w-full py-2.5 rounded-xl bg-white dark:bg-stone-800 border border-cream-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-brand-500 transition"
                      >
                        ดูรายละเอียดสิ่งประดิษฐ์เพิ่มเติม
                      </button>
                    )}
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
              className="p-1.5 rounded-lg text-stone-400/60 hover:text-brand-600 dark:hover:text-amber-300 hover:bg-cream-200/60 dark:hover:bg-stone-800 transition"
            >
              <Lock className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </footer>

      {/* ================= MOBILE BOTTOM NAVIGATION ================= */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1c1916]/95 backdrop-blur border-t border-cream-200 dark:border-stone-800 px-4 py-2">
        <div className="grid grid-cols-2 gap-2 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setMobileTab("search")}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition ${
              mobileTab === "search"
                ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-amber-300"
                : "text-stone-500 dark:text-stone-400"
            }`}
          >
            <Search className="w-4 h-4" />
            <span>ค้นหา</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("map")}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition ${
              mobileTab === "map"
                ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-amber-300"
                : "text-stone-500 dark:text-stone-400"
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>แผนผัง</span>
          </button>
        </div>
      </nav>

      {/* ================= DETAIL MODAL ================= */}
      <InventionDetailModal
        invention={detailInvention}
        category={
          detailInvention ? categoryMap[detailInvention.category_id] || null : null
        }
        booth={detailInvention ? boothMap[detailInvention.booth_id] || null : null}
        onClose={() => setDetailInvention(null)}
        onViewOnMap={handleLocateOnMap}
      />
    </div>
  );
}
