import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { BOOTHS, CATEGORIES, INITIAL_INVENTIONS } from "@/data/mockData";
import { Booth, Category, Invention } from "@/types/database";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("YOUR_PROJECT_ID") &&
    !supabaseAnonKey.includes("YOUR_SUPABASE_ANON_KEY")
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

const LOCAL_STORAGE_KEY = "project_og_inventions_v1";

export function loadLocalInventions(): Invention[] {
  if (typeof window === "undefined") return INITIAL_INVENTIONS;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return INITIAL_INVENTIONS;
    const parsed = JSON.parse(raw) as Invention[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_INVENTIONS;
  } catch {
    return INITIAL_INVENTIONS;
  }
}

export function saveLocalInventions(items: Invention[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchAllExhibitionData(): Promise<{
  categories: Category[];
  booths: Booth[];
  inventions: Invention[];
  source: "supabase" | "demo";
}> {
  if (!supabase) {
    return {
      categories: CATEGORIES,
      booths: BOOTHS,
      inventions: loadLocalInventions(),
      source: "demo",
    };
  }

  try {
    const [catRes, boothRes, invRes] = await Promise.all([
      supabase.from("categories").select("*").order("category_id"),
      supabase.from("booths").select("*").order("booth_id"),
      supabase.from("inventions").select("*").order("invention_id"),
    ]);

    if (catRes.error || boothRes.error || invRes.error) {
      return {
        categories: CATEGORIES,
        booths: BOOTHS,
        inventions: loadLocalInventions(),
        source: "demo",
      };
    }

    const categories: Category[] =
      catRes.data && catRes.data.length > 0
        ? catRes.data.map((c) => {
            const fallback =
              CATEGORIES.find((fc) => fc.category_id === c.category_id) ||
              CATEGORIES[0];
            return {
              ...fallback,
              ...c,
              short_name: c.category_name || fallback.short_name,
              icon: fallback.icon,
            };
          })
        : CATEGORIES;

    const booths: Booth[] =
      boothRes.data && boothRes.data.length > 0
        ? boothRes.data.map((b) => {
            const fallback =
              BOOTHS.find((fb) => fb.booth_id === b.booth_id) || BOOTHS[0];
            return {
              ...fallback,
              ...b,
            };
          })
        : BOOTHS;

    const inventions: Invention[] =
      invRes.data && invRes.data.length > 0 ? invRes.data : INITIAL_INVENTIONS;

    return { categories, booths, inventions, source: "supabase" };
  } catch {
    return {
      categories: CATEGORIES,
      booths: BOOTHS,
      inventions: loadLocalInventions(),
      source: "demo",
    };
  }
}
