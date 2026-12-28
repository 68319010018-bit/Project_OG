"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Minus,
  Maximize2,
  Hand,
  Crosshair,
  Pencil,
  Trash2,
  QrCode,
  MapPin,
  CheckCircle2,
  CircleDashed,
  Navigation,
  X,
  Clock,
} from "lucide-react";
import { Booth, Category, Invention, ZoneCode } from "@/types/database";
import { getWalkingSteps } from "@/data/mockData";
import { formatRelativeThaiTime } from "@/lib/formatTime";

interface AdminBoothMapProps {
  booths: Booth[];
  categories: Category[];
  inventions: Invention[];
  onAddAtBooth: (boothId: string) => void;
  onEditInvention: (inv: Invention) => void;
  onDeleteInvention: (id: number) => void;
  onOpenBoothQr: (boothId: string, label: string) => void;
}

const ZONE_COLOR: Record<
  ZoneCode,
  { solid: string; soft: string; border: string; text: string }
> = {
  A: { solid: "#6D5BD0", soft: "#EFEBFD", border: "#9B8CE6", text: "#4836A8" },
  B: { solid: "#0E94A8", soft: "#E0F5F9", border: "#55C0D1", text: "#0B5F6D" },
  C: { solid: "#2563EB", soft: "#E3EEFF", border: "#6DA0FA", text: "#184196" },
  D: { solid: "#16A34A", soft: "#E1F7E9", border: "#5FD188", text: "#125E32" },
  E: { solid: "#CA8A04", soft: "#FDF7D6", border: "#E0BD42", text: "#725B00" },
  F: { solid: "#EA580C", soft: "#FDEEE0", border: "#F49C66", text: "#8B4309" },
  G: { solid: "#DC2626", soft: "#FDE7E5", border: "#F08178", text: "#8F2418" },
};

const ALL_ZONES: ZoneCode[] = ["A", "B", "C", "D", "E", "F", "G"];
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

export default function AdminBoothMap({
  booths,
  categories,
  inventions,
  onAddAtBooth,
  onEditInvention,
  onDeleteInvention,
  onOpenBoothQr,
}: AdminBoothMapProps) {
  const mapCardRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [selectedBoothId, setSelectedBoothId] = useState<string | null>(null);
  const [popoverBoothId, setPopoverBoothId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OCCUPIED" | "EMPTY">(
    "ALL"
  );
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | "ALL">("ALL");
  const [hoveredBoothId, setHoveredBoothId] = useState<string | null>(null);

  // Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);
  const pinchStartRef = useRef<{ distance: number; zoom: number } | null>(null);
  const hasDraggedRef = useRef(false);

  const inventionByBooth = useMemo(() => {
    const map: Record<string, Invention> = {};
    inventions.forEach((inv) => {
      map[inv.booth_id] = inv;
    });
    return map;
  }, [inventions]);

  const categoryMap = useMemo(() => {
    const map: Record<number, Category> = {};
    categories.forEach((c) => {
      map[c.category_id] = c;
    });
    return map;
  }, [categories]);

  const clampPan = useCallback(
    (nextX: number, nextY: number, currentZoom: number) => {
      const el = viewportRef.current;
      if (!el || currentZoom <= 1) {
        return { x: 0, y: 0 };
      }
      const maxOffsetX = (el.clientWidth * (currentZoom - 1)) / 2 + 40;
      const maxOffsetY = (el.clientHeight * (currentZoom - 1)) / 2 + 40;
      return {
        x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
        y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
      };
    },
    []
  );

  const updateZoom = useCallback(
    (targetZoom: number) => {
      const clamped = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, +targetZoom.toFixed(2))
      );
      setZoom(clamped);
      setPan((prev) => clampPan(prev.x, prev.y, clamped));
    },
    [clampPan]
  );

  const handleZoomIn = () => updateZoom(zoom + 0.35);
  const handleZoomOut = () => updateZoom(zoom - 0.35);
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && zoom <= 1) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.18 : -0.18;
      updateZoom(zoom + delta);
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [zoom, updateZoom]);

  const getDistance = (
    p1: { x: number; y: number },
    p2: { x: number; y: number }
  ) => Math.hypot(p2.x - p1.x, p2.y - p1.y);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 1) {
      hasDraggedRef.current = false;
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      pinchStartRef.current = null;
    } else if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      pinchStartRef.current = {
        distance: getDistance(pts[0], pts[1]),
        zoom,
      };
      dragStartRef.current = null;
      hasDraggedRef.current = true;
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = getDistance(pts[0], pts[1]);
      if (pinchStartRef.current.distance > 0) {
        const scale = dist / pinchStartRef.current.distance;
        updateZoom(pinchStartRef.current.zoom * scale);
      }
      return;
    }

    if (activePointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 5) {
        hasDraggedRef.current = true;
        if (zoom > 1) {
          if (!isDragging) {
            setIsDragging(true);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }
          setPan(
            clampPan(
              dragStartRef.current.panX + dx,
              dragStartRef.current.panY + dy,
              zoom
            )
          );
        }
      }
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  };

  const zoneSummary = useMemo(() => {
    return ALL_ZONES.map((zone) => {
      const zoneBooths = booths.filter((b) => b.zone_code === zone);
      const occupied = zoneBooths.filter((b) =>
        Boolean(inventionByBooth[b.booth_id])
      ).length;
      return {
        zone,
        total: zoneBooths.length,
        occupied,
        empty: zoneBooths.length - occupied,
      };
    });
  }, [booths, inventionByBooth]);

  const emptyBooths = useMemo(() => {
    return booths.filter(
      (b) =>
        !inventionByBooth[b.booth_id] &&
        (zoneFilter === "ALL" || b.zone_code === zoneFilter)
    );
  }, [booths, inventionByBooth, zoneFilter]);

  const occupiedCount = useMemo(
    () => booths.filter((b) => Boolean(inventionByBooth[b.booth_id])).length,
    [booths, inventionByBooth]
  );

  // Only show selected booth if it matches the active zone & status filters
  const selectedBooth = useMemo(() => {
    if (!selectedBoothId) return null;
    const b = booths.find((item) => item.booth_id === selectedBoothId) || null;
    if (!b) return null;
    if (zoneFilter !== "ALL" && b.zone_code !== zoneFilter) return null;
    const isOcc = Boolean(inventionByBooth[b.booth_id]);
    if (statusFilter === "OCCUPIED" && !isOcc) return null;
    if (statusFilter === "EMPTY" && isOcc) return null;
    return b;
  }, [booths, selectedBoothId, zoneFilter, statusFilter, inventionByBooth]);

  const selectedInvention = selectedBooth
    ? inventionByBooth[selectedBooth.booth_id] || null
    : null;
  const selectedCategory = selectedInvention
    ? categoryMap[selectedInvention.category_id] || null
    : null;
  const hoveredBooth =
    booths.find((b) => b.booth_id === hoveredBoothId) || null;
  const popoverBooth =
    selectedBooth && popoverBoothId === selectedBooth.booth_id
      ? selectedBooth
      : null;
  const popoverInvention = popoverBooth
    ? inventionByBooth[popoverBooth.booth_id] || null
    : null;
  const selectedSteps = selectedBooth ? getWalkingSteps(selectedBooth) : [];

  const handleZoneFilterClick = (zone: ZoneCode) => {
    const nextZone = zoneFilter === zone ? "ALL" : zone;
    setZoneFilter(nextZone);
    if (nextZone !== "ALL" && selectedBoothId) {
      const b = booths.find((item) => item.booth_id === selectedBoothId);
      if (!b || b.zone_code !== nextZone) {
        setSelectedBoothId(null);
        setPopoverBoothId(null);
      }
    }
  };

  const handleStatusFilterClick = (next: "ALL" | "OCCUPIED" | "EMPTY") => {
    setStatusFilter(next);
    if (selectedBoothId) {
      const isOcc = Boolean(inventionByBooth[selectedBoothId]);
      if (
        (next === "OCCUPIED" && !isOcc) ||
        (next === "EMPTY" && isOcc)
      ) {
        setSelectedBoothId(null);
        setPopoverBoothId(null);
      }
    }
  };

  const handleFocusSelectedBooth = () => {
    if (!selectedBooth || !viewportRef.current) return;
    const el = viewportRef.current;
    const targetZoom = 1.7;
    const normX = (selectedBooth.pos_x + 20) / 706 - 0.5;
    const normY = (selectedBooth.pos_y + 15) / 610 - 0.5;
    const targetPanX = -normX * el.clientWidth * targetZoom;
    const targetPanY = -normY * el.clientHeight * targetZoom;
    setZoom(targetZoom);
    setPan(clampPan(targetPanX, targetPanY, targetZoom));
  };

  const handleSelectBoothWithPopover = (
    boothId: string,
    shouldScrollToMap = false
  ) => {
    if (!shouldScrollToMap && hasDraggedRef.current) return;

    // Clicking the same booth again toggles off selection (unless coming from empty list)
    if (!shouldScrollToMap && selectedBoothId === boothId) {
      setSelectedBoothId(null);
      setPopoverBoothId(null);
      return;
    }

    setSelectedBoothId(boothId);
    setPopoverBoothId(boothId);

    if (shouldScrollToMap && mapCardRef.current) {
      handleResetView();
      if (window.innerWidth < 1280) {
        mapCardRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }
  };

  const handleDoubleClickMap = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (zoom > 1.1) {
      handleResetView();
    } else {
      updateZoom(1.7);
    }
  };

  // Smart popover position when at 100% zoom; docks cleanly at bottom-center when zoomed in
  const popoverPos = useMemo(() => {
    if (!popoverBooth) return null;
    if (zoom > 1.05) {
      return { dockedBottom: true as const };
    }

    const boothCenterX = ((popoverBooth.pos_x + 20) / 706) * 100;
    const boothTopY = (popoverBooth.pos_y / 610) * 100;
    const boothBottomY = ((popoverBooth.pos_y + 30) / 610) * 100;

    let translateX = "-50%";
    let leftPct = boothCenterX;
    if (boothCenterX > 65) {
      translateX = "-100%";
      leftPct = Math.min(97, ((popoverBooth.pos_x + 40) / 706) * 100);
    } else if (boothCenterX < 35) {
      translateX = "0%";
      leftPct = Math.max(3, (popoverBooth.pos_x / 706) * 100);
    }

    const showBelow = boothTopY < 26;
    const topPct = showBelow ? boothBottomY : boothTopY;
    const translateY = showBelow ? "10px" : "calc(-100% - 10px)";

    return {
      dockedBottom: false as const,
      left: `${leftPct}%`,
      top: `${topPct}%`,
      transform: `translate(${translateX}, ${translateY})`,
    };
  }, [popoverBooth, zoom]);

  return (
    <div className="space-y-4">
      {/* Zone Occupancy Summary Strip: Horizontal scroll on Mobile, 7-col grid on Desktop */}
      <div className="flex sm:grid sm:grid-cols-4 lg:grid-cols-7 gap-2 overflow-x-auto pb-1 sm:pb-0 -mx-1 px-1">
        {zoneSummary.map((z) => {
          const c = ZONE_COLOR[z.zone];
          const active = zoneFilter === z.zone;
          return (
            <button
              key={z.zone}
              type="button"
              onClick={() => handleZoneFilterClick(z.zone)}
              className={`min-w-[104px] sm:min-w-0 shrink-0 rounded-xl p-2.5 text-left border transition-all active:scale-95 ${
                active
                  ? "bg-white dark:bg-stone-800 shadow-md ring-2"
                  : "bg-white/90 dark:bg-[#221f1c] border-cream-200 dark:border-stone-800 hover:border-stone-400"
              }`}
              style={
                active
                  ? { borderColor: c.solid, boxShadow: `0 0 0 2px ${c.solid}33` }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-stone-100">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.solid }}
                  />
                  โซน {z.zone}
                </span>
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300">
                  {z.occupied}/{z.total}
                </span>
              </div>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1">
                ว่าง {z.empty} บูธ
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Map (Left 8 cols) + Inspector & Empty Booths stacked on Right (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Detailed 84-booth Admin Map with Zoom & Drag-to-Pan */}
        <div
          ref={mapCardRef}
          className="xl:col-span-8 bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 p-4 sm:p-5 space-y-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-white">
                แผนผังควบคุมบูธทั้งหมด (Admin Map)
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                สีเข้ม = มีสิ่งประดิษฐ์แล้ว • เส้นประ = บูธว่าง (คลิกบูธเพื่อจัดการ หรือคลิกที่ว่างเพื่อยกเลิก)
              </p>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-cream-100 dark:bg-stone-900 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => handleStatusFilterClick("ALL")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  statusFilter === "ALL"
                    ? "bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-sm"
                    : "text-stone-500"
                }`}
              >
                ทั้งหมด ({booths.length})
              </button>
              <button
                type="button"
                onClick={() => handleStatusFilterClick("OCCUPIED")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  statusFilter === "OCCUPIED"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-stone-500"
                }`}
              >
                มีข้อมูล ({occupiedCount})
              </button>
              <button
                type="button"
                onClick={() => handleStatusFilterClick("EMPTY")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  statusFilter === "EMPTY"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "text-stone-500"
                }`}
              >
                ว่าง ({booths.length - occupiedCount})
              </button>
            </div>
          </div>

          {/* Map Canvas with Pan & Zoom */}
          <div className="relative rounded-2xl bg-[#f7f2eb] dark:bg-[#1d1916] border border-cream-200 dark:border-stone-800 map-dot-grid overflow-hidden">
            {/* Zoom & Focus Controls top-right */}
            <div className="absolute top-3 right-3 z-20 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="ซูมเข้า"
                title="ซูมเข้า"
                className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 active:scale-90 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
              <span className="px-1.5 py-0.5 rounded-md bg-white/90 dark:bg-stone-800/90 border border-cream-200 dark:border-stone-700 text-[10px] font-bold text-stone-600 dark:text-stone-300 shadow-sm select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="ซูมออก"
                title="ซูมออก"
                className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 active:scale-90 transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              {selectedBooth && (
                <button
                  type="button"
                  onClick={handleFocusSelectedBooth}
                  aria-label="โฟกัสบูธที่เลือก"
                  title={`ซูมโฟกัสที่บูธ ${selectedBooth.booth_id}`}
                  className="w-8 h-8 rounded-lg bg-brand-600 hover:bg-brand-700 text-white shadow-sm flex items-center justify-center active:scale-90 transition"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleResetView}
                aria-label="รีเซ็ตมุมมอง"
                title="รีเซ็ตมุมมอง 100%"
                className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 active:scale-90 transition"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Hover Tooltip */}
            {hoveredBooth && hoveredBooth.booth_id !== popoverBoothId && (
              <div className="pointer-events-none hidden sm:flex absolute top-3 left-3 z-20 items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-900/90 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold shadow-lg animate-menu-pop max-w-[300px]">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: ZONE_COLOR[hoveredBooth.zone_code].solid,
                  }}
                />
                <span className="font-bold shrink-0">
                  {hoveredBooth.booth_id}
                </span>
                <span className="opacity-60">•</span>
                <span className="truncate">
                  {inventionByBooth[hoveredBooth.booth_id]
                    ? inventionByBooth[hoveredBooth.booth_id].invention_name
                    : "บูธว่าง (คลิกเพื่อดูและเพิ่มข้อมูล)"}
                </span>
              </div>
            )}

            {/* Pan/Zoom hint */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 dark:bg-stone-900/80 border border-cream-200/80 dark:border-stone-700/80 text-[10px] font-medium text-stone-500 dark:text-stone-400 backdrop-blur-sm">
              <Hand className="w-3 h-3 shrink-0" />
              <span>
                {zoom > 1
                  ? "ลากเพื่อเลื่อน • ดับเบิลคลิกเพื่อรีเซ็ต"
                  : "คลิกบูธเพื่อจัดการ • ดับเบิลคลิกเพื่อซูม"}
              </span>
            </div>

            {/* Floating Quick Action Popover */}
            {popoverBooth && popoverPos && (
              <div
                key={`pop-${popoverBooth.booth_id}`}
                style={
                  popoverPos.dockedBottom
                    ? undefined
                    : {
                        left: popoverPos.left,
                        top: popoverPos.top,
                        transform: popoverPos.transform,
                      }
                }
                className={
                  popoverPos.dockedBottom
                    ? "absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-xs"
                    : "absolute z-30 w-56 sm:w-64"
                }
              >
                <div className="rounded-2xl bg-white/95 dark:bg-[#231d19]/95 backdrop-blur-md border border-cream-200 dark:border-stone-700 shadow-2xl p-3 space-y-2.5 animate-menu-pop">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-bold text-white shrink-0"
                        style={{
                          backgroundColor:
                            ZONE_COLOR[popoverBooth.zone_code].solid,
                        }}
                      >
                        {popoverBooth.booth_id}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-900 dark:text-white truncate">
                          {popoverInvention
                            ? popoverInvention.invention_name
                            : `โซน ${popoverBooth.zone_code} • บูธว่าง`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPopoverBoothId(null)}
                      aria-label="ปิดป็อปอัป"
                      className="w-6 h-6 rounded-lg bg-cream-100 dark:bg-stone-800 text-stone-500 hover:text-stone-900 dark:hover:text-white flex items-center justify-center shrink-0 active:scale-90 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {popoverInvention ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPopoverBoothId(null);
                          onEditInvention(popoverInvention);
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition"
                      >
                        <Pencil className="w-3 h-3" />
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPopoverBoothId(null);
                          onOpenBoothQr(
                            popoverBooth.booth_id,
                            popoverInvention.invention_name
                          );
                        }}
                        className="py-1.5 px-2.5 rounded-xl bg-cream-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-brand-100 text-[11px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition"
                      >
                        <QrCode className="w-3 h-3" />
                        QR
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPopoverBoothId(null);
                          onAddAtBooth(popoverBooth.booth_id);
                        }}
                        className="btn-shine flex-1 py-1.5 px-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        เพิ่มข้อมูลบูธนี้
                      </button>
                      <button
                        type="button"
                        onClick={() => setPopoverBoothId(null)}
                        className="py-1.5 px-2.5 rounded-xl bg-cream-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-[11px] font-semibold active:scale-95 transition"
                      >
                        ปิด
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Smooth Pan & Zoom Viewport */}
            <div
              ref={viewportRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              onDoubleClick={handleDoubleClickMap}
              className={`relative overflow-hidden p-2 sm:p-3 touch-none select-none ${
                zoom > 1
                  ? isDragging
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : "cursor-default"
              }`}
            >
              <div
                className="mx-auto will-change-transform"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: "center center",
                  transition: isDragging ? "none" : "transform 200ms ease-out",
                }}
              >
                <svg
                  viewBox="0 0 706 610"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label="แผนผังควบคุมบูธสำหรับแอดมิน"
                  onClick={(e) => {
                    if (e.target === e.currentTarget && !hasDraggedRef.current) {
                      setSelectedBoothId(null);
                      setPopoverBoothId(null);
                    }
                  }}
                >
                  {/* Stage */}
                  <rect
                    x="253"
                    y="18"
                    width="200"
                    height="34"
                    rx="10"
                    className="fill-[#4B392B] dark:fill-[#5E4938]"
                  />
                  <text
                    x="353"
                    y="40"
                    textAnchor="middle"
                    className="fill-white text-[14px] font-semibold"
                  >
                    เวที
                  </text>

                  <rect
                    x="220"
                    y="62"
                    width="266"
                    height="20"
                    rx="6"
                    className="fill-[#E7D4BA] dark:fill-[#493D30]"
                  />
                  <text
                    x="353"
                    y="76"
                    textAnchor="middle"
                    className="fill-[#6B5034] dark:fill-[#E5CFAF] text-[11px] font-medium"
                  >
                    ที่นั่งรับรอง
                  </text>

                  <rect
                    x="160"
                    y="90"
                    width="386"
                    height="20"
                    rx="6"
                    className="fill-[#ECE7DE] dark:fill-[#332E29]"
                  />
                  <text
                    x="353"
                    y="104"
                    textAnchor="middle"
                    className="fill-[#746A5E] dark:fill-[#BFB6AA] text-[10.5px] font-medium"
                  >
                    ที่นั่งพิธีเปิด • 50 ที่นั่ง
                  </text>

                  {/* Selected Booth Radar Ripple (only when booth matches active filter!) */}
                  {selectedBooth && (
                    <circle
                      key={`admin-radar-${selectedBooth.booth_id}`}
                      cx={selectedBooth.pos_x + 20}
                      cy={selectedBooth.pos_y + 15}
                      r="18"
                      fill="none"
                      stroke={ZONE_COLOR[selectedBooth.zone_code].solid}
                      strokeWidth="3"
                      className="animate-radar-ripple pointer-events-none"
                    />
                  )}

                  {/* All 84 Booths */}
                  {booths.map((booth) => {
                    const inv = inventionByBooth[booth.booth_id];
                    const isOccupied = Boolean(inv);
                    const isSelected = selectedBooth?.booth_id === booth.booth_id;
                    const zoneMatch =
                      zoneFilter === "ALL" || booth.zone_code === zoneFilter;
                    const statusMatch =
                      statusFilter === "ALL" ||
                      (statusFilter === "OCCUPIED" && isOccupied) ||
                      (statusFilter === "EMPTY" && !isOccupied);
                    const dimmed = !zoneMatch || !statusMatch;
                    const col = ZONE_COLOR[booth.zone_code];

                    return (
                      <g
                        key={booth.booth_id}
                        onClick={() =>
                          handleSelectBoothWithPopover(booth.booth_id)
                        }
                        onMouseEnter={() => setHoveredBoothId(booth.booth_id)}
                        onMouseLeave={() =>
                          setHoveredBoothId((prev) =>
                            prev === booth.booth_id ? null : prev
                          )
                        }
                        className="cursor-pointer transition-opacity duration-150"
                        style={{ opacity: dimmed ? 0.18 : 1 }}
                      >
                        <rect
                          x={booth.pos_x}
                          y={booth.pos_y}
                          width="40"
                          height="30"
                          rx="6"
                          fill={isOccupied ? col.solid : col.soft}
                          stroke={isSelected ? "#111827" : col.border}
                          strokeWidth={
                            isSelected ? "2.8" : isOccupied ? "0" : "1.5"
                          }
                          strokeDasharray={
                            isOccupied || isSelected ? undefined : "4 2.5"
                          }
                          className="transition-all duration-150 hover:brightness-95"
                        />
                        <text
                          x={booth.pos_x + 20}
                          y={booth.pos_y + 19}
                          textAnchor="middle"
                          fill={isOccupied ? "#ffffff" : col.text}
                          className="text-[11px] font-bold pointer-events-none"
                        >
                          {booth.booth_id}
                        </text>

                        {isOccupied && (
                          <circle
                            cx={booth.pos_x + 36}
                            cy={booth.pos_y + 4}
                            r="4.5"
                            fill="#10B981"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            className="pointer-events-none"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Registration desks & Entrance */}
                  <rect
                    x="44"
                    y="550"
                    width="210"
                    height="26"
                    rx="8"
                    className="fill-[#E9DEC9] dark:fill-[#383028]"
                  />
                  <text
                    x="149"
                    y="567"
                    textAnchor="middle"
                    className="fill-[#705B43] dark:fill-[#D7C4AB] text-[11px] font-semibold"
                  >
                    ลงทะเบียน 1–3
                  </text>

                  <rect
                    x="452"
                    y="550"
                    width="210"
                    height="26"
                    rx="8"
                    className="fill-[#E9DEC9] dark:fill-[#383028]"
                  />
                  <text
                    x="557"
                    y="567"
                    textAnchor="middle"
                    className="fill-[#705B43] dark:fill-[#D7C4AB] text-[11px] font-semibold"
                  >
                    ลงทะเบียน 4–7
                  </text>

                  <rect
                    x="293"
                    y="568"
                    width="124"
                    height="30"
                    rx="10"
                    className="fill-[#4B392B] dark:fill-[#5E4938]"
                  />
                  <text
                    x="355"
                    y="587"
                    textAnchor="middle"
                    className="fill-white text-[12px] font-semibold"
                  >
                    ↑ ทางเข้า
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Selected Booth Inspector + Empty Booths Card right underneath! */}
        <div className="xl:col-span-4 space-y-4">
          {selectedBooth ? (
            <div
              key={selectedBooth.booth_id}
              className="bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 p-5 space-y-4 shadow-sm animate-fade-slide-up"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-base shadow-sm shrink-0"
                    style={{
                      backgroundColor: ZONE_COLOR[selectedBooth.zone_code].solid,
                    }}
                  >
                    {selectedBooth.booth_id}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-stone-900 dark:text-white">
                      บูธ {selectedBooth.booth_id} (โซน {selectedBooth.zone_code})
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-0.5 px-2 py-0.5 rounded-full ${
                        selectedInvention
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      }`}
                    >
                      {selectedInvention ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          มีสิ่งประดิษฐ์แล้ว
                        </>
                      ) : (
                        <>
                          <CircleDashed className="w-3 h-3" />
                          บูธว่าง
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenBoothQr(
                        selectedBooth.booth_id,
                        selectedInvention?.invention_name ||
                          `บูธ ${selectedBooth.booth_id}`
                      )
                    }
                    title="สร้าง QR Code ของบูธนี้"
                    className="p-2 rounded-xl bg-cream-100 dark:bg-stone-800 hover:bg-brand-100 text-stone-700 dark:text-stone-200 hover:text-brand-700 active:scale-90 transition"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBoothId(null);
                      setPopoverBoothId(null);
                    }}
                    title="ยกเลิกการเลือกบูธ"
                    className="p-2 rounded-xl bg-cream-100 dark:bg-stone-800 hover:bg-cream-200 text-stone-500 hover:text-stone-900 dark:hover:text-white active:scale-90 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-cream-50 dark:bg-stone-900/70 p-2.5 border border-cream-200 dark:border-stone-800">
                  <p className="text-[10px] text-stone-500">พิกัดบนแผนผัง</p>
                  <p className="font-bold text-stone-800 dark:text-stone-200 mt-0.5">
                    X: {selectedBooth.pos_x}, Y: {selectedBooth.pos_y}
                  </p>
                </div>
                <div className="rounded-xl bg-cream-50 dark:bg-stone-900/70 p-2.5 border border-cream-200 dark:border-stone-800">
                  <p className="text-[10px] text-stone-500">ตำแหน่งโซน</p>
                  <p className="font-bold text-stone-800 dark:text-stone-200 mt-0.5">
                    {selectedBooth.section === "upper"
                      ? "แถวบน (ใกล้เวที)"
                      : "แถวล่าง (ใกล้ทางเข้า)"}
                  </p>
                </div>
              </div>

              {selectedInvention ? (
                <div className="rounded-2xl bg-cream-50 dark:bg-stone-900/60 border border-cream-200 dark:border-stone-800 p-4 space-y-3">
                  {selectedInvention.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedInvention.image_url}
                      alt={selectedInvention.invention_name}
                      className="w-full h-32 object-cover rounded-xl border border-cream-200 dark:border-stone-700"
                    />
                  )}
                  <div>
                    <p className="text-[11px] font-semibold text-stone-500">
                      สิ่งประดิษฐ์ในบูธนี้
                    </p>
                    <h4 className="font-bold text-sm text-stone-900 dark:text-white mt-0.5">
                      {selectedInvention.invention_name}
                    </h4>
                    {selectedCategory && (
                      <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">
                        {selectedCategory.icon} {selectedCategory.category_name}
                      </p>
                    )}
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      ทีม: {selectedInvention.team_name}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-stone-400 mt-1.5">
                      <Clock className="w-3 h-3" />
                      <span>
                        {formatRelativeThaiTime(selectedInvention.updated_at)}
                      </span>
                    </p>
                  </div>

                  {selectedInvention.description && (
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-3">
                      {selectedInvention.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditInvention(selectedInvention)}
                      className="py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      แก้ไขข้อมูล
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDeleteInvention(selectedInvention.invention_id)
                      }
                      className="py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ลบออก
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-cream-200 dark:border-stone-700 p-4 text-center space-y-3">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    บูธ <strong>{selectedBooth.booth_id}</strong>{" "}
                    ยังไม่มีข้อมูลสิ่งประดิษฐ์
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddAtBooth(selectedBooth.booth_id)}
                    className="btn-shine w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition"
                  >
                    <Plus className="w-4 h-4" />
                    เพิ่มสิ่งประดิษฐ์ลงบูธ {selectedBooth.booth_id}
                  </button>
                </div>
              )}

              <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>เส้นทางเดินจากทางเข้า</span>
                </div>
                <ol className="space-y-1 text-[11px] text-amber-900/90 dark:text-amber-200/80">
                  {selectedSteps.map((s, i) => (
                    <li key={i}>
                      {i + 1}. {s}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#221f1c] rounded-3xl border border-dashed border-cream-200 dark:border-stone-700 p-5 text-center space-y-2 shadow-sm">
              <div className="w-10 h-10 mx-auto rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-600 dark:text-amber-300 flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-stone-800 dark:text-stone-100">
                เลือกบูธบนแผนผังเพื่อจัดการ
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                คลิกที่บูธใดก็ได้บนผัง หรือเลือกจากรายชื่อบูธว่างด้านล่างนี้
              </p>
            </div>
          )}

          {/* Empty Booths Quick-Pick Card placed right underneath Inspector (no scrolling down below map!) */}
          <div className="bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                <h3 className="text-xs font-bold text-stone-900 dark:text-white">
                  รายชื่อบูธที่ยังว่าง ({emptyBooths.length})
                  {zoneFilter !== "ALL" && ` • โซน ${zoneFilter}`}
                </h3>
              </div>
              {zoneFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setZoneFilter("ALL")}
                  className="text-[11px] font-semibold text-brand-600 hover:underline"
                >
                  ทุกโซน
                </button>
              )}
            </div>

            {emptyBooths.length === 0 ? (
              <p className="text-xs text-emerald-600 font-semibold">
                ทุกบูธในโซนนี้มีข้อมูลครบแล้ว!
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-52 overflow-y-auto py-1.5 px-1">
                {emptyBooths.map((b) => {
                  const col = ZONE_COLOR[b.zone_code];
                  const isSelected = selectedBooth?.booth_id === b.booth_id;
                  return (
                    <button
                      key={b.booth_id}
                      type="button"
                      onClick={() =>
                        handleSelectBoothWithPopover(b.booth_id, true)
                      }
                      title={`คลิกเพื่อชี้ตำแหน่งบูธ ${b.booth_id} บนแผนผัง`}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all hover:-translate-y-0.5 active:scale-90 ${
                        isSelected
                          ? "ring-2 ring-stone-900 dark:ring-white shadow-sm"
                          : ""
                      }`}
                      style={{
                        backgroundColor: col.soft,
                        color: col.text,
                        borderColor: col.border,
                      }}
                    >
                      {b.booth_id}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
