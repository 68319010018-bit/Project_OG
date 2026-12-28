import { Booth, Category, Invention, ZoneCode } from "@/types/database";

export const CATEGORIES: Category[] = [
  {
    category_id: 1,
    category_name: "หุ่นยนต์และระบบอัตโนมัติ",
    short_name: "หุ่นยนต์และระบบอัตโนมัติ",
    icon: "🤖",
    zone_code: "A",
    color_hex: "#6D5BD0",
    bg_light: "#EAE6FC",
    text_dark: "#4836A8",
    reg_desk: "ฝั่งซ้าย (ลงทะเบียน 1–3)",
  },
  {
    category_id: 2,
    category_name: "พลังงานและสิ่งแวดล้อม",
    short_name: "พลังงานและสิ่งแวดล้อม",
    icon: "⚡",
    zone_code: "B",
    color_hex: "#16A3B8",
    bg_light: "#DCF4F8",
    text_dark: "#0E6F7E",
    reg_desk: "ฝั่งซ้าย (ลงทะเบียน 1–3)",
  },
  {
    category_id: 3,
    category_name: "ดิจิทัลและซอฟต์แวร์",
    short_name: "ดิจิทัลและซอฟต์แวร์",
    icon: "💻",
    zone_code: "C",
    color_hex: "#3B82F6",
    bg_light: "#E0EEFF",
    text_dark: "#1E55B7",
    reg_desk: "ฝั่งซ้าย (ลงทะเบียน 1–3)",
  },
  {
    category_id: 4,
    category_name: "เกษตรและอาหาร",
    short_name: "เกษตรและอาหาร",
    icon: "🌱",
    zone_code: "D",
    color_hex: "#22A06B",
    bg_light: "#DCF5E8",
    text_dark: "#146B47",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
  {
    category_id: 5,
    category_name: "สุขภาพและความปลอดภัย",
    short_name: "สุขภาพและความปลอดภัย",
    icon: "🩺",
    zone_code: "E",
    color_hex: "#C4A000",
    bg_light: "#FBF4CC",
    text_dark: "#856B00",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
  {
    category_id: 6,
    category_name: "การออกแบบและสร้างสรรค์",
    short_name: "การออกแบบและสร้างสรรค์",
    icon: "🎨",
    zone_code: "F",
    color_hex: "#E68A2E",
    bg_light: "#FDEBD6",
    text_dark: "#9F5710",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
  {
    category_id: 7,
    category_name: "นวัตกรรมชุมชน",
    short_name: "นวัตกรรมชุมชน",
    icon: "🏘️",
    zone_code: "G",
    color_hex: "#E05A47",
    bg_light: "#FDE4E0",
    text_dark: "#A43323",
    reg_desk: "ฝั่งขวา (ลงทะเบียน 4–7)",
  },
];

export const CATEGORY_BY_ZONE: Record<ZoneCode, Category> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.zone_code] = cat;
    return acc;
  },
  {} as Record<ZoneCode, Category>
);

export const CATEGORY_BY_ID: Record<number, Category> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.category_id] = cat;
    return acc;
  },
  {} as Record<number, Category>
);

/**
 * Exact 84-booth coordinates matching the Figma Building 107 Years floor plan
 * SVG viewBox: 0 0 720 620
 * Center vertical aisle: x = 355
 * Middle horizontal aisle: y = 312
 * Entrance: (355, 578)
 */
const COL_X = [44, 118, 166, 234, 282, 390, 438, 506, 554, 622];
const UPPER_Y = [132, 174, 216, 258];
const LOWER_Y = [334, 376, 418, 460, 502];

interface BoothSeed {
  id: string;
  zone: ZoneCode;
  col: number;
  row: number;
  section: "upper" | "lower";
}

const BOOTH_SEEDS: BoothSeed[] = [
  // Upper section (40 booths)
  { id: "A09", zone: "A", col: 0, row: 0, section: "upper" },
  { id: "A08", zone: "A", col: 0, row: 1, section: "upper" },
  { id: "A07", zone: "A", col: 0, row: 2, section: "upper" },
  { id: "A06", zone: "A", col: 0, row: 3, section: "upper" },

  { id: "A10", zone: "A", col: 1, row: 0, section: "upper" },
  { id: "A11", zone: "A", col: 1, row: 1, section: "upper" },
  { id: "A12", zone: "A", col: 1, row: 2, section: "upper" },
  { id: "A13", zone: "A", col: 1, row: 3, section: "upper" },

  { id: "B04", zone: "B", col: 2, row: 0, section: "upper" },
  { id: "B03", zone: "B", col: 2, row: 1, section: "upper" },
  { id: "B02", zone: "B", col: 2, row: 2, section: "upper" },
  { id: "B01", zone: "B", col: 2, row: 3, section: "upper" },

  { id: "B05", zone: "B", col: 3, row: 0, section: "upper" },
  { id: "B06", zone: "B", col: 3, row: 1, section: "upper" },
  { id: "B07", zone: "B", col: 3, row: 2, section: "upper" },
  { id: "B08", zone: "B", col: 3, row: 3, section: "upper" },

  { id: "C08", zone: "C", col: 4, row: 0, section: "upper" },
  { id: "C07", zone: "C", col: 4, row: 1, section: "upper" },
  { id: "C06", zone: "C", col: 4, row: 2, section: "upper" },
  { id: "C05", zone: "C", col: 4, row: 3, section: "upper" },

  { id: "D01", zone: "D", col: 5, row: 0, section: "upper" },
  { id: "D02", zone: "D", col: 5, row: 1, section: "upper" },
  { id: "D03", zone: "D", col: 5, row: 2, section: "upper" },
  { id: "D04", zone: "D", col: 5, row: 3, section: "upper" },

  { id: "D10", zone: "D", col: 6, row: 0, section: "upper" },
  { id: "D11", zone: "D", col: 6, row: 1, section: "upper" },
  { id: "E01", zone: "E", col: 6, row: 2, section: "upper" },
  { id: "E02", zone: "E", col: 6, row: 3, section: "upper" },

  { id: "F08", zone: "F", col: 7, row: 0, section: "upper" },
  { id: "F07", zone: "F", col: 7, row: 1, section: "upper" },
  { id: "F06", zone: "F", col: 7, row: 2, section: "upper" },
  { id: "F05", zone: "F", col: 7, row: 3, section: "upper" },

  { id: "F09", zone: "F", col: 8, row: 0, section: "upper" },
  { id: "F10", zone: "F", col: 8, row: 1, section: "upper" },
  { id: "F11", zone: "F", col: 8, row: 2, section: "upper" },
  { id: "F12", zone: "F", col: 8, row: 3, section: "upper" },

  { id: "G04", zone: "G", col: 9, row: 0, section: "upper" },
  { id: "G03", zone: "G", col: 9, row: 1, section: "upper" },
  { id: "G02", zone: "G", col: 9, row: 2, section: "upper" },
  { id: "G01", zone: "G", col: 9, row: 3, section: "upper" },

  // Lower section (44 booths)
  { id: "A05", zone: "A", col: 0, row: 0, section: "lower" },
  { id: "A04", zone: "A", col: 0, row: 1, section: "lower" },
  { id: "A03", zone: "A", col: 0, row: 2, section: "lower" },
  { id: "A02", zone: "A", col: 0, row: 3, section: "lower" },
  { id: "A01", zone: "A", col: 0, row: 4, section: "lower" },

  { id: "A14", zone: "A", col: 1, row: 0, section: "lower" },
  { id: "A15", zone: "A", col: 1, row: 1, section: "lower" },
  { id: "A16", zone: "A", col: 1, row: 2, section: "lower" },
  { id: "A17", zone: "A", col: 1, row: 3, section: "lower" },
  { id: "A18", zone: "A", col: 1, row: 4, section: "lower" },

  { id: "A22", zone: "A", col: 2, row: 1, section: "lower" },
  { id: "A21", zone: "A", col: 2, row: 2, section: "lower" },
  { id: "A20", zone: "A", col: 2, row: 3, section: "lower" },
  { id: "A19", zone: "A", col: 2, row: 4, section: "lower" },

  { id: "B09", zone: "B", col: 3, row: 0, section: "lower" },
  { id: "B10", zone: "B", col: 3, row: 1, section: "lower" },
  { id: "B11", zone: "B", col: 3, row: 2, section: "lower" },

  { id: "C04", zone: "C", col: 4, row: 0, section: "lower" },
  { id: "C03", zone: "C", col: 4, row: 1, section: "lower" },
  { id: "C02", zone: "C", col: 4, row: 2, section: "lower" },
  { id: "C01", zone: "C", col: 4, row: 3, section: "lower" },

  { id: "D05", zone: "D", col: 5, row: 0, section: "lower" },
  { id: "D06", zone: "D", col: 5, row: 1, section: "lower" },
  { id: "D07", zone: "D", col: 5, row: 2, section: "lower" },
  { id: "D08", zone: "D", col: 5, row: 3, section: "lower" },
  { id: "D09", zone: "D", col: 5, row: 4, section: "lower" },

  { id: "E03", zone: "E", col: 6, row: 0, section: "lower" },
  { id: "E04", zone: "E", col: 6, row: 1, section: "lower" },
  { id: "E05", zone: "E", col: 6, row: 2, section: "lower" },
  { id: "E06", zone: "E", col: 6, row: 3, section: "lower" },
  { id: "E07", zone: "E", col: 6, row: 4, section: "lower" },

  { id: "F04", zone: "F", col: 7, row: 0, section: "lower" },
  { id: "F03", zone: "F", col: 7, row: 1, section: "lower" },
  { id: "F02", zone: "F", col: 7, row: 2, section: "lower" },
  { id: "F01", zone: "F", col: 7, row: 3, section: "lower" },
  { id: "E08", zone: "E", col: 7, row: 4, section: "lower" },

  { id: "F13", zone: "F", col: 8, row: 0, section: "lower" },
  { id: "F14", zone: "F", col: 8, row: 1, section: "lower" },
  { id: "F15", zone: "F", col: 8, row: 2, section: "lower" },
  { id: "F16", zone: "F", col: 8, row: 3, section: "lower" },
  { id: "F17", zone: "F", col: 8, row: 4, section: "lower" },

  { id: "F20", zone: "F", col: 9, row: 2, section: "lower" },
  { id: "F19", zone: "F", col: 9, row: 3, section: "lower" },
  { id: "F18", zone: "F", col: 9, row: 4, section: "lower" },
];

function buildDirectionHint(seed: BoothSeed): string {
  const isLeft = seed.col <= 4;
  const sideText = isLeft ? "เลี้ยวซ้าย" : "เลี้ยวขวา";
  const areaText =
    seed.section === "upper"
      ? "เดินเลยทางเดินกลางขึ้นไปทางเวที"
      : "เดินตรงถึงทางเดินกลาง";
  if (seed.col === 0) {
    return `เดินตรงถึงทางเดินกลางแล้วเลี้ยวซ้ายสุดไปยังบูธ ${seed.id}`;
  }
  if (seed.col === 9) {
    return `เดินตรงถึงทางเดินกลางแล้วเลี้ยวขวาสุดไปยังบูธ ${seed.id}`;
  }
  return `${areaText}แล้ว${sideText}ไปยังบูธ ${seed.id}`;
}

export const BOOTHS: Booth[] = BOOTH_SEEDS.map((seed) => {
  const cat = CATEGORY_BY_ZONE[seed.zone];
  return {
    booth_id: seed.id,
    category_id: cat.category_id,
    zone_code: seed.zone,
    pos_x: COL_X[seed.col],
    pos_y: seed.section === "upper" ? UPPER_Y[seed.row] : LOWER_Y[seed.row],
    status: "active",
    section: seed.section,
    direction_hint: buildDirectionHint(seed),
  };
});

export const BOOTH_BY_ID: Record<string, Booth> = BOOTHS.reduce(
  (acc, booth) => {
    acc[booth.booth_id] = booth;
    return acc;
  },
  {} as Record<string, Booth>
);

export const INITIAL_INVENTIONS: Invention[] = [
  {
    invention_id: 1,
    invention_name: "เครื่องรดน้ำอัจฉริยะ",
    description:
      "ระบบรดน้ำต้นไม้อัตโนมัติควบคุมด้วยเซนเซอร์วัดความชื้นในดินและสั่งงานผ่านสมาร์ตโฟน ช่วยประหยัดน้ำและลดเวลาดูแลแปลงเกษตร",
    team_name: "วิทยาลัยเทคนิคนครศรีธรรมราช",
    image_url: "",
    category_id: 1,
    booth_id: "A05",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 2,
    invention_name: "ระบบตรวจวัดฝุ่น PM2.5",
    description:
      "สถานีตรวจวัดคุณภาพอากาศขนาดกะทัดรัด แสดงค่าฝุ่น PM2.5 แบบเรียลไทม์พร้อมแจ้งเตือนผ่านแอปพลิเคชันเมื่อค่าเกินมาตรฐาน",
    team_name: "วิทยาลัยเทคนิคนครศรีธรรมราช",
    image_url: "",
    category_id: 3,
    booth_id: "C08",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 3,
    invention_name: "ตู้อบแห้งพลังงานแสงอาทิตย์",
    description:
      "ตู้อบแห้งผลผลิตทางการเกษตรควบคุมอุณหภูมิอัตโนมัติด้วยพลังงานโซลาร์เซลล์ ช่วยยืดอายุอาหารและสะอาดปลอดภัย",
    team_name: "วิทยาลัยเทคนิคนครศรีธรรมราช",
    image_url: "",
    category_id: 5,
    booth_id: "E03",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 4,
    invention_name: "อุปกรณ์แจ้งเตือนน้ำท่วม",
    description:
      "เครื่องตรวจวัดระดับน้ำอัตโนมัติด้วยคลื่นอัลตราโซนิก ส่งสัญญาณเตือนภัยฉุกเฉินและแจ้งพิกัดไปยังชุมชนล่วงหน้า",
    team_name: "วิทยาลัยเทคนิคนครศรีธรรมราช",
    image_url: "",
    category_id: 7,
    booth_id: "G02",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 5,
    invention_name: "รถเข็นช่วยพยุงผู้สูงอายุอัจฉริยะ",
    description:
      "อุปกรณ์ช่วยเดินสำหรับผู้สูงอายุพร้อมระบบเบรกอัตโนมัติเมื่อตรวจพบทางลาดชัน และปุ่มขอความช่วยเหลือฉุกเฉิน",
    team_name: "แผนกวิชาช่างไฟฟ้ากำลัง วท.นครศรีธรรมราช",
    image_url: "",
    category_id: 1,
    booth_id: "A12",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 6,
    invention_name: "เครื่องปอกเปลือกมะพร้าวอัตโนมัติ",
    description:
      "เครื่องจักรขนาดเล็กช่วยลดแรงงานในการปอกเปลือกมะพร้าวสำหรับเกษตรกรและผู้ประกอบการชุมชน ปลอดภัยและรวดเร็ว",
    team_name: "แผนกวิชาช่างกลโรงงาน วท.นครศรีธรรมราช",
    image_url: "",
    category_id: 2,
    booth_id: "B04",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 7,
    invention_name: "แท่นชาร์จพลังงานแสงอาทิตย์แบบพกพา",
    description:
      "ชุดชาร์จแบตเตอรี่โซลาร์เซลล์ประสิทธิภาพสูงพร้อมระบบจัดการพลังงานอัจฉริยะ เหมาะสำหรับพื้นที่ห่างไกลและงานภาคสนาม",
    team_name: "แผนกวิชาอิเล็กทรอนิกส์ วท.นครศรีธรรมราช",
    image_url: "",
    category_id: 4,
    booth_id: "D03",
    updated_at: "2026-12-20T08:00:00Z",
  },
  {
    invention_id: 8,
    invention_name: "หุ่นยนต์คัดแยกขยะรีไซเคิลด้วย AI",
    description:
      "ระบบคัดแยกขวดพลาสติก กระป๋อง และกระดาษอัตโนมัติโดยใช้กล้องประมวลผลภาพและแขนกลความแม่นยำสูง",
    team_name: "แผนกวิชาเทคโนโลยีสารสนเทศ วท.นครศรีธรรมราช",
    image_url: "",
    category_id: 6,
    booth_id: "F14",
    updated_at: "2026-12-20T08:00:00Z",
  },
];

/**
 * Generates a collision-free SVG polyline path from Entrance (355, 568) to the
 * front edge of the target booth strictly following the 5 open vertical aisles
 * and the middle horizontal cross aisle (never crossing through or behind booths).
 */
export function getWalkingRoutePoints(booth: Booth): string {
  const entranceX = 355;
  const entranceY = 568;
  const midAisleY = 312;
  const targetY = booth.pos_y + 15;

  // Map each of the 10 booth columns to its adjacent open vertical aisle & front edge X
  const getAisleAndEntry = (posX: number): { aisleX: number; entryX: number } => {
    if (posX <= 60) return { aisleX: 101, entryX: posX + 40 }; // Col 0 -> Aisle 1
    if (posX <= 130) return { aisleX: 101, entryX: posX }; // Col 1 -> Aisle 1
    if (posX <= 180) return { aisleX: 220, entryX: posX + 40 }; // Col 2 -> Aisle 2
    if (posX <= 250) return { aisleX: 220, entryX: posX }; // Col 3 -> Aisle 2
    if (posX <= 300) return { aisleX: 355, entryX: posX + 40 }; // Col 4 -> Center Aisle
    if (posX <= 405) return { aisleX: 355, entryX: posX }; // Col 5 -> Center Aisle
    if (posX <= 455) return { aisleX: 492, entryX: posX + 40 }; // Col 6 -> Aisle 4
    if (posX <= 520) return { aisleX: 492, entryX: posX }; // Col 7 -> Aisle 4
    if (posX <= 575) return { aisleX: 608, entryX: posX + 40 }; // Col 8 -> Aisle 5
    return { aisleX: 608, entryX: posX }; // Col 9 -> Aisle 5
  };

  const { aisleX, entryX } = getAisleAndEntry(booth.pos_x);

  // Booths facing the Center Main Aisle (Col 4 & Col 5): walk straight up and turn in
  if (aisleX === entranceX) {
    return `${entranceX},${entranceY} ${entranceX},${targetY} ${entryX},${targetY}`;
  }

  // All other booths: Center Aisle -> Middle Horizontal Aisle -> Booth's open vertical aisle -> Booth front edge
  return `${entranceX},${entranceY} ${entranceX},${midAisleY} ${aisleX},${midAisleY} ${aisleX},${targetY} ${entryX},${targetY}`;
}

/**
 * Generates an SVG path `d` string matching getWalkingRoutePoints for <animateMotion>
 */
export function getWalkingRoutePathD(booth: Booth): string {
  const pts = getWalkingRoutePoints(booth).split(" ");
  if (pts.length === 0) return "";
  return pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.replace(",", " ")}`).join(" ");
}

/**
 * Generates clear step-by-step walking directions (1 -> 2 -> 3)
 */
export function getWalkingSteps(booth: Booth): string[] {
  const isLeft = booth.pos_x < 355;
  const isFarEdge = booth.pos_x <= 60 || booth.pos_x >= 600;
  const turnText = isLeft
    ? isFarEdge
      ? "เลี้ยวซ้ายสุด"
      : "เลี้ยวซ้าย"
    : isFarEdge
      ? "เลี้ยวขวาสุด"
      : "เลี้ยวขวา";

  const step2 =
    booth.section === "upper"
      ? "เดินตรงผ่านทางเดินกลางขึ้นไปฝั่งเวที"
      : "เดินตรงไปถึงทางเดินกลาง";

  const step3 = `${turnText}ไปยังโซน ${booth.zone_code} บูธ ${booth.booth_id}`;

  return ["เข้าประตูทางเข้า อาคาร 107 ปี", step2, step3];
}
