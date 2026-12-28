export type ZoneCode = "A" | "B" | "C" | "D" | "E" | "F" | "G";

export interface Category {
  category_id: number;
  category_name: string;
  short_name: string;
  icon: string;
  zone_code: ZoneCode;
  color_hex: string;
  bg_light: string;
  text_dark: string;
  reg_desk: string;
}

export interface Booth {
  booth_id: string;
  category_id: number;
  zone_code: ZoneCode;
  pos_x: number; // SVG coordinate X (0..720)
  pos_y: number; // SVG coordinate Y (0..620)
  status: "active" | "empty" | "maintenance";
  section: "upper" | "lower";
  direction_hint: string;
}

export interface Invention {
  invention_id: number;
  invention_name: string;
  description: string;
  team_name: string;
  image_url: string;
  category_id: number;
  booth_id: string;
  updated_by?: number | null;
  updated_at?: string;
}

export interface AdminUser {
  admin_id: number;
  username: string;
  full_name: string;
}

export interface EnrichedInvention extends Invention {
  category: Category;
  booth: Booth;
}
