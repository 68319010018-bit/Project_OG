"use client";

import React, { useState } from "react";
import { Plus, Minus, Maximize2 } from "lucide-react";
import { Booth, Category, ZoneCode } from "@/types/database";
import { getWalkingRoutePoints } from "@/data/mockData";

interface BoothMapProps {
  booths: Booth[];
  categories: Category[];
  selectedBoothId: string | null;
  activeZone: ZoneCode | "ALL";
  onSelectBooth: (boothId: string) => void;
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

export default function BoothMap({
  booths,
  categories,
  selectedBoothId,
  activeZone,
  onSelectBooth,
}: BoothMapProps) {
  const [zoom, setZoom] = useState(1);

  const selectedBooth =
    booths.find((b) => b.booth_id === selectedBoothId) || null;

  const selectedCategory = selectedBooth
    ? categories.find((c) => c.category_id === selectedBooth.category_id)
    : null;

  const handleZoomIn = () => setZoom((z) => Math.min(1.6, +(z + 0.2).toFixed(2)));
  const handleZoomOut = () => setZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)));
  const handleReset = () => setZoom(1);

  return (
    <div className="relative rounded-2xl bg-[#f7f2eb] dark:bg-[#1d1916] border border-cream-200 dark:border-stone-800 overflow-hidden map-dot-grid">
      {/* Zoom controls floating top-right */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="ซูมเข้า"
          className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 transition"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="ซูมออก"
          className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 transition"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="รีเซ็ตมุมมอง"
          title="รีเซ็ตมุมมอง"
          className="w-8 h-8 rounded-lg bg-white/95 dark:bg-stone-800/95 border border-cream-200 dark:border-stone-700 shadow-sm flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-brand-50 dark:hover:bg-stone-700 transition"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable zoom container */}
      <div className="overflow-auto p-2 sm:p-3">
        <div
          className="mx-auto transition-transform duration-200 origin-top"
          style={{
            width: `${zoom * 100}%`,
            minWidth: "320px",
          }}
        >
          <svg
            viewBox="0 0 706 610"
            className="w-full h-auto select-none"
            role="img"
            aria-label="แผนผังบูธจัดแสดง อาคาร 107 ปี"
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

            {/* Decorative empty slots in lower B/C area like Figma */}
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

            {/* Animated dashed walking path from Entrance to Selected Booth */}
            {selectedBooth && (
              <g>
                <polyline
                  points={getWalkingRoutePoints(selectedBooth)}
                  fill="none"
                  stroke={selectedCategory?.color_hex || "#6D5BD0"}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="route-dash-animated"
                />
              </g>
            )}

            {/* All 84 Booths */}
            {booths.map((booth) => {
              const isSelected = booth.booth_id === selectedBoothId;
              const isDimmed =
                activeZone !== "ALL" && booth.zone_code !== activeZone && !isSelected;
              const style = ZONE_FILL[booth.zone_code];

              return (
                <g
                  key={booth.booth_id}
                  onClick={() => onSelectBooth(booth.booth_id)}
                  className="cursor-pointer transition-opacity duration-150"
                  style={{ opacity: isDimmed ? 0.3 : 1 }}
                >
                  <rect
                    x={booth.pos_x}
                    y={booth.pos_y}
                    width="40"
                    height="30"
                    rx="6"
                    fill={isSelected ? style.active : style.pastel}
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
                      strokeWidth="2"
                      opacity="0.55"
                    />
                  )}
                  <text
                    x={booth.pos_x + 20}
                    y={booth.pos_y + 19}
                    textAnchor="middle"
                    fill={isSelected ? "#ffffff" : style.text}
                    className="text-[11px] font-bold pointer-events-none"
                  >
                    {booth.booth_id}
                  </text>
                </g>
              );
            })}

            {/* Pin marker above selected booth */}
            {selectedBooth && (
              <g
                transform={`translate(${selectedBooth.pos_x + 20}, ${
                  selectedBooth.pos_y - 6
                })`}
              >
                <g className="pin-bounce">
                  <circle
                    cx="0"
                    cy="-12"
                    r="11"
                    fill={selectedCategory?.color_hex || "#6D5BD0"}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                  <circle cx="0" cy="-12" r="3.5" fill="#ffffff" />
                  <polygon
                    points="-5,-3 5,-3 0,4"
                    fill={selectedCategory?.color_hex || "#6D5BD0"}
                  />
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
