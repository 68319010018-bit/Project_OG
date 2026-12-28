"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Minus, Maximize2, Hand, Crosshair } from "lucide-react";
import { Booth, Category, Invention, ZoneCode } from "@/types/database";
import {
  getWalkingRoutePathD,
  getWalkingRoutePoints,
} from "@/data/mockData";

interface BoothMapProps {
  booths: Booth[];
  categories: Category[];
  inventions?: Invention[];
  selectedBoothId: string | null;
  activeZone: ZoneCode | "ALL";
  highlightedBoothIds?: Set<string> | null;
  onSelectBooth: (boothId: string | null) => void;
}

const ZONE_FILL: Record<
  ZoneCode,
  { pastel: string; active: string; text: string; darkPastel: string }
> = {
  A: {
    pastel: "#C9C0F8",
    active: "#6D5BD0",
    text: "#3E2F96",
    darkPastel: "#453A82",
  },
  B: {
    pastel: "#ADE8F4",
    active: "#0E94A8",
    text: "#0B5F6D",
    darkPastel: "#1A5F6B",
  },
  C: {
    pastel: "#9EC5FE",
    active: "#2563EB",
    text: "#184196",
    darkPastel: "#1F4485",
  },
  D: {
    pastel: "#A7E8BD",
    active: "#16A34A",
    text: "#125E32",
    darkPastel: "#1C5C36",
  },
  E: {
    pastel: "#F5EB9C",
    active: "#CA8A04",
    text: "#725B00",
    darkPastel: "#6B5B14",
  },
  F: {
    pastel: "#FBCFA0",
    active: "#EA580C",
    text: "#8B4309",
    darkPastel: "#7D4316",
  },
  G: {
    pastel: "#F9B4AB",
    active: "#DC2626",
    text: "#8F2418",
    darkPastel: "#7C2A23",
  },
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

export default function BoothMap({
  booths,
  categories,
  inventions = [],
  selectedBoothId,
  activeZone,
  highlightedBoothIds = null,
  onSelectBooth,
}: BoothMapProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredBoothId, setHoveredBoothId] = useState<string | null>(null);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);
  const pinchStartRef = useRef<{
    distance: number;
    zoom: number;
  } | null>(null);
  const hasDraggedRef = useRef(false);

  const inventionByBooth = useMemo(() => {
    const map: Record<string, Invention> = {};
    inventions.forEach((inv) => {
      map[inv.booth_id] = inv;
    });
    return map;
  }, [inventions]);

  const selectedBooth = useMemo(() => {
    if (!selectedBoothId) return null;
    const found = booths.find((b) => b.booth_id === selectedBoothId) || null;
    if (!found) return null;
    if (activeZone !== "ALL" && found.zone_code !== activeZone) return null;
    if (highlightedBoothIds !== null && !highlightedBoothIds.has(found.booth_id))
      return null;
    return found;
  }, [booths, selectedBoothId, activeZone, highlightedBoothIds]);

  const hoveredBooth =
    booths.find((b) => b.booth_id === hoveredBoothId) || null;

  const selectedCategory = selectedBooth
    ? categories.find((c) => c.category_id === selectedBooth.category_id)
    : null;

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
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Focus & zoom directly onto the selected booth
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

  const handleBoothClick = (boothId: string) => {
    if (hasDraggedRef.current) return;
    // Toggle off if clicking the same booth again
    if (selectedBoothId === boothId) {
      onSelectBooth(null);
    } else {
      onSelectBooth(boothId);
    }
  };

  const handleDoubleClickMap = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (zoom > 1.1) {
      handleReset();
    } else {
      updateZoom(1.7);
    }
  };

  const routePathD = selectedBooth ? getWalkingRoutePathD(selectedBooth) : "";
  const routeColor = selectedBooth
    ? ZONE_FILL[selectedBooth.zone_code].active
    : selectedCategory?.color_hex || "#6D5BD0";

  return (
    <div className="relative rounded-2xl bg-[#f7f2eb] dark:bg-[#1d1916] border border-cream-200 dark:border-stone-800 overflow-hidden map-dot-grid">
      {/* Zoom & Focus controls floating top-right */}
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
          onClick={handleReset}
          aria-label="รีเซ็ตมุมมอง"
          title="รีเซ็ตมุมมอง 100%"
          className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 active:scale-90 transition"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Desktop Hover Tooltip floating top-left */}
      {hoveredBooth && (
        <div className="pointer-events-none hidden sm:flex absolute top-3 left-3 z-20 items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-900/90 dark:bg-stone-100/95 text-white dark:text-stone-900 text-xs font-semibold shadow-lg backdrop-blur-sm animate-menu-pop max-w-[260px]">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: ZONE_FILL[hoveredBooth.zone_code].active }}
          />
          <span className="font-bold shrink-0">{hoveredBooth.booth_id}</span>
          <span className="opacity-60">•</span>
          <span className="truncate">
            {inventionByBooth[hoveredBooth.booth_id]?.invention_name ||
              `บูธว่าง (โซน ${hoveredBooth.zone_code})`}
          </span>
        </div>
      )}

      {/* Subtle pan/zoom helper badge */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 dark:bg-stone-900/80 border border-cream-200/80 dark:border-stone-700/80 text-[10px] font-medium text-stone-500 dark:text-stone-400 backdrop-blur-sm">
        <Hand className="w-3 h-3 shrink-0" />
        <span>
          {zoom > 1
            ? "ลากเพื่อเลื่อน • ดับเบิลคลิกเพื่อรีเซ็ต"
            : "แตะบูธเพื่อดูเส้นทาง • ดับเบิลคลิกเพื่อซูม"}
        </span>
      </div>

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
            aria-label="แผนผังบูธจัดแสดง อาคาร 107 ปี"
            onClick={(e) => {
              if (e.target === e.currentTarget && !hasDraggedRef.current) {
                onSelectBooth(null);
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

            {/* VIP Seating */}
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

            {/* Opening ceremony seating */}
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

            {/* Decorative empty slots in lower B/C area */}
            <rect
              x="234"
              y="460"
              width="40"
              height="30"
              rx="6"
              className="fill-[#E5DED4] dark:fill-[#2C2723]"
            />
            <rect
              x="234"
              y="502"
              width="40"
              height="30"
              rx="6"
              className="fill-[#E5DED4] dark:fill-[#2C2723]"
            />
            <rect
              x="282"
              y="502"
              width="40"
              height="30"
              rx="6"
              className="fill-[#E5DED4] dark:fill-[#2C2723]"
            />

            {/* Radar Ripple GPS Pulse behind selected booth */}
            {selectedBooth && (
              <g
                key={`radar-${selectedBooth.booth_id}`}
                className="pointer-events-none"
              >
                <circle
                  cx={selectedBooth.pos_x + 20}
                  cy={selectedBooth.pos_y + 15}
                  r="18"
                  fill="none"
                  stroke={routeColor}
                  strokeWidth="3"
                  className="animate-radar-ripple"
                />
              </g>
            )}

            {/* All 84 Booths */}
            {booths.map((booth) => {
              const isSelected = selectedBooth?.booth_id === booth.booth_id;
              const isZoneDimmed =
                activeZone !== "ALL" && booth.zone_code !== activeZone;
              const isCategoryDimmed =
                highlightedBoothIds !== null &&
                !highlightedBoothIds.has(booth.booth_id);
              const isDimmed = isZoneDimmed || isCategoryDimmed;
              const isCategoryMatch =
                highlightedBoothIds !== null &&
                highlightedBoothIds.has(booth.booth_id);
              const style = ZONE_FILL[booth.zone_code];

              return (
                <g
                  key={booth.booth_id}
                  onClick={() => handleBoothClick(booth.booth_id)}
                  onMouseEnter={() => setHoveredBoothId(booth.booth_id)}
                  onMouseLeave={() =>
                    setHoveredBoothId((prev) =>
                      prev === booth.booth_id ? null : prev
                    )
                  }
                  className="cursor-pointer transition-opacity duration-200"
                  style={{ opacity: isDimmed ? 0.2 : 1 }}
                >
                  <rect
                    x={booth.pos_x}
                    y={booth.pos_y}
                    width="40"
                    height="30"
                    rx="6"
                    fill={
                      isSelected || isCategoryMatch ? style.active : style.pastel
                    }
                    stroke={isSelected ? "#ffffff" : "transparent"}
                    strokeWidth={isSelected ? "2.5" : "0"}
                    className="transition-all duration-150 hover:brightness-95"
                  />
                  {isSelected && (
                    <rect
                      x={booth.pos_x - 3}
                      y={booth.pos_y - 3}
                      width="46"
                      height="36"
                      rx="8"
                      fill="none"
                      stroke={style.active}
                      strokeWidth="2.5"
                      className="animate-booth-glow"
                    />
                  )}
                  <text
                    x={booth.pos_x + 20}
                    y={booth.pos_y + 19}
                    textAnchor="middle"
                    fill={
                      isSelected || isCategoryMatch ? "#ffffff" : style.text
                    }
                    className="text-[11px] font-bold pointer-events-none"
                  >
                    {booth.booth_id}
                  </text>
                </g>
              );
            })}

            {/* Animated dashed walking path + glowing travelling orb (above booths, strictly on open aisles) */}
            {selectedBooth && (
              <g
                key={`route-${selectedBooth.booth_id}`}
                className="pointer-events-none"
              >
                <polyline
                  points={getWalkingRoutePoints(selectedBooth)}
                  fill="none"
                  stroke={routeColor}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="route-dash-animated"
                />
                {routePathD && (
                  <circle
                    r="5"
                    fill={routeColor}
                    stroke="#ffffff"
                    strokeWidth="2"
                  >
                    <animateMotion
                      dur="2.2s"
                      repeatCount="indefinite"
                      path={routePathD}
                    />
                  </circle>
                )}
              </g>
            )}

            {/* Pin marker above selected booth */}
            {selectedBooth && (
              <g
                transform={`translate(${selectedBooth.pos_x + 20}, ${
                  selectedBooth.pos_y - 6
                })`}
                className="pointer-events-none"
              >
                <g className="pin-bounce">
                  <circle
                    cx="0"
                    cy="-12"
                    r="11"
                    fill={routeColor}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                  <circle cx="0" cy="-12" r="3.5" fill="#ffffff" />
                  <polygon points="-5,-3 5,-3 0,4" fill={routeColor} />
                </g>
              </g>
            )}

            {/* Registration desks left & right */}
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

            {/* Entrance pill */}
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
  );
}
