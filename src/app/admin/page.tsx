"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  Lock,
  Database,
  Search,
  CheckCircle2,
  X,
  KeyRound,
  QrCode,
  Map as MapIcon,
  Table as TableIcon,
  Upload,
  AlertTriangle,
} from "lucide-react";
import {
  fetchAllExhibitionData,
  isSupabaseConfigured,
  saveLocalInventions,
  supabase,
} from "@/lib/supabase";
import { BOOTHS, CATEGORIES, INITIAL_INVENTIONS } from "@/data/mockData";
import { Booth, Category, Invention } from "@/types/database";
import AdminBoothMap from "@/components/AdminBoothMap";
import QrCodeModal from "@/components/QrCodeModal";
import CountUp from "@/components/CountUp";
import { formatRelativeThaiTime } from "@/lib/formatTime";

const ADMIN_SESSION_KEY = "project_og_admin_session_v2";
const LOCAL_ADMIN_CREDS_KEY = "project_og_local_admin_creds_v1";

interface LoggedInAdmin {
  admin_id: number;
  username: string;
  full_name: string;
}

function getLocalAdminCreds(): { username: string; password: string } {
  if (typeof window === "undefined") {
    return { username: "admin", password: "admin1234" };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_ADMIN_CREDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.username && parsed.password) return parsed;
    }
  } catch {
    // fallback
  }
  return { username: "admin", password: "admin1234" };
}

/**
 * Compress an uploaded image file to a crisp lightweight JPEG data URL (max 720px wide)
 */
function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

export default function AdminPage() {
  const [currentAdmin, setCurrentAdmin] = useState<LoggedInAdmin | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [booths, setBooths] = useState<Booth[]>(BOOTHS);
  const [inventions, setInventions] = useState<Invention[]>(INITIAL_INVENTIONS);
  const [source, setSource] = useState<"supabase" | "demo">("demo");
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"map" | "table">("map");

  // Toast notification
  const [statusMessage, setStatusMessage] = useState("");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Invention Modal form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState("");
  const [formTeam, setFormTeam] = useState("วิทยาลัยเทคนิคนครศรีธรรมราช");
  const [formBoothId, setFormBoothId] = useState("A01");
  const [formCategoryId, setFormCategoryId] = useState<number>(1);
  const [formDesc, setFormDesc] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Account settings modal state
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newUsernameInput, setNewUsernameInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [accountError, setAccountError] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  // QR Code Modal state
  const [qrModal, setQrModal] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
    targetUrl: string;
    fileName: string;
  }>({
    isOpen: false,
    title: "",
    subtitle: "",
    targetUrl: "",
    fileName: "qr-code",
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.sessionStorage.getItem(ADMIN_SESSION_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as LoggedInAdmin;
          if (parsed?.username) setCurrentAdmin(parsed);
        }
      } catch {
        // ignore invalid session
      }
    }
    fetchAllExhibitionData()
      .then((res) => {
        setCategories(res.categories);
        setBooths(res.booths);
        setInventions(res.inventions);
        setSource(res.source);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const categoryMap = useMemo(() => {
    const map: Record<number, Category> = {};
    categories.forEach((c) => {
      map[c.category_id] = c;
    });
    return map;
  }, [categories]);

  const inventionByBooth = useMemo(() => {
    const map: Record<string, Invention> = {};
    inventions.forEach((inv) => {
      map[inv.booth_id] = inv;
    });
    return map;
  }, [inventions]);

  const occupiedBoothCount = useMemo(
    () => booths.filter((b) => Boolean(inventionByBooth[b.booth_id])).length,
    [booths, inventionByBooth]
  );

  const filteredInventions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inventions;
    return inventions.filter(
      (i) =>
        i.invention_name.toLowerCase().includes(q) ||
        i.booth_id.toLowerCase().includes(q) ||
        i.team_name.toLowerCase().includes(q)
    );
  }, [inventions, search]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setStatusMessage(""), 3200);
  };

  const openMainQrModal = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    setQrModal({
      isOpen: true,
      title: "QR Code หน้าเว็บหลักนิทรรศการ",
      subtitle: "สำหรับติดหน้าประตูทางเข้า อาคาร 107 ปี",
      targetUrl: origin || "https://project-og-lovat.vercel.app",
      fileName: "QR-Building-107-Main",
    });
  };

  const openBoothQrModal = (boothId: string, label: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    setQrModal({
      isOpen: true,
      title: `QR Code บูธ ${boothId}`,
      subtitle: label,
      targetUrl: `${origin}/?booth=${encodeURIComponent(boothId)}`,
      fileName: `QR-Booth-${boothId}`,
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);

    const trimmedUser = username.trim();

    try {
      if (supabase && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from("admins")
          .select("admin_id, username, full_name")
          .eq("username", trimmedUser)
          .eq("password_hash", password)
          .maybeSingle();

        if (!error && data) {
          const loggedIn: LoggedInAdmin = {
            admin_id: data.admin_id,
            username: data.username,
            full_name: data.full_name,
          };
          setCurrentAdmin(loggedIn);
          window.sessionStorage.setItem(
            ADMIN_SESSION_KEY,
            JSON.stringify(loggedIn)
          );
          setPassword("");
          return;
        }

        if (error) {
          const localCreds = getLocalAdminCreds();
          if (
            trimmedUser === localCreds.username &&
            password === localCreds.password
          ) {
            const loggedIn: LoggedInAdmin = {
              admin_id: 1,
              username: trimmedUser,
              full_name: "ผู้ดูแลระบบ",
            };
            setCurrentAdmin(loggedIn);
            window.sessionStorage.setItem(
              ADMIN_SESSION_KEY,
              JSON.stringify(loggedIn)
            );
            setPassword("");
            return;
          }
        }

        setLoginError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
        return;
      }

      const localCreds = getLocalAdminCreds();
      if (
        trimmedUser === localCreds.username &&
        password === localCreds.password
      ) {
        const loggedIn: LoggedInAdmin = {
          admin_id: 1,
          username: trimmedUser,
          full_name: "ผู้ดูแลระบบ",
        };
        setCurrentAdmin(loggedIn);
        window.sessionStorage.setItem(
          ADMIN_SESSION_KEY,
          JSON.stringify(loggedIn)
        );
        setPassword("");
      } else {
        setLoginError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setCurrentAdmin(null);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  };

  const openAccountModal = () => {
    setCurrentPasswordInput("");
    setNewUsernameInput(currentAdmin?.username || "");
    setNewPasswordInput("");
    setConfirmPasswordInput("");
    setAccountError("");
    setIsAccountModalOpen(true);
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAdmin) return;
    setAccountError("");

    const trimmedNewUser = newUsernameInput.trim();
    if (!trimmedNewUser) {
      setAccountError("กรุณากรอกชื่อผู้ใช้ใหม่");
      return;
    }
    if (newPasswordInput.length < 4) {
      setAccountError("รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร");
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setAccountError("รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setSavingAccount(true);
    try {
      if (supabase && isSupabaseConfigured) {
        const { data: verifyData, error: verifyError } = await supabase
          .from("admins")
          .select("admin_id")
          .eq("admin_id", currentAdmin.admin_id)
          .eq("password_hash", currentPasswordInput)
          .maybeSingle();

        if (verifyError) {
          setAccountError(
            "ไม่สามารถเข้าถึงตาราง admins ได้ กรุณารัน Policy ใน Supabase SQL Editor ก่อน"
          );
          return;
        }
        if (!verifyData) {
          setAccountError("รหัสผ่านเดิมไม่ถูกต้อง");
          return;
        }

        const { error: updateError } = await supabase
          .from("admins")
          .update({
            username: trimmedNewUser,
            password_hash: newPasswordInput,
          })
          .eq("admin_id", currentAdmin.admin_id);

        if (updateError) {
          setAccountError("บันทึกไม่สำเร็จ ชื่อผู้ใช้นี้อาจถูกใช้งานแล้ว");
          return;
        }

        const updatedAdmin: LoggedInAdmin = {
          ...currentAdmin,
          username: trimmedNewUser,
        };
        setCurrentAdmin(updatedAdmin);
        window.sessionStorage.setItem(
          ADMIN_SESSION_KEY,
          JSON.stringify(updatedAdmin)
        );
        setIsAccountModalOpen(false);
        showToast("เปลี่ยนชื่อผู้ใช้และรหัสผ่านบน Supabase เรียบร้อยแล้ว");
      } else {
        const localCreds = getLocalAdminCreds();
        if (currentPasswordInput !== localCreds.password) {
          setAccountError("รหัสผ่านเดิมไม่ถูกต้อง");
          return;
        }
        window.localStorage.setItem(
          LOCAL_ADMIN_CREDS_KEY,
          JSON.stringify({
            username: trimmedNewUser,
            password: newPasswordInput,
          })
        );
        const updatedAdmin: LoggedInAdmin = {
          ...currentAdmin,
          username: trimmedNewUser,
        };
        setCurrentAdmin(updatedAdmin);
        window.sessionStorage.setItem(
          ADMIN_SESSION_KEY,
          JSON.stringify(updatedAdmin)
        );
        setIsAccountModalOpen(false);
        showToast("เปลี่ยนชื่อผู้ใช้และรหัสผ่านเรียบร้อยแล้ว");
      }
    } finally {
      setSavingAccount(false);
    }
  };

  const openAddForm = (presetBoothId?: string) => {
    setEditingId(null);
    setFormName("");
    setFormTeam("วิทยาลัยเทคนิคนครศรีธรรมราช");
    const firstEmptyBooth = booths.find((b) => !inventionByBooth[b.booth_id]);
    setFormBoothId(
      presetBoothId || firstEmptyBooth?.booth_id || booths[0]?.booth_id || "A01"
    );
    setFormCategoryId(categories[0]?.category_id || 1);
    setFormDesc("");
    setFormImageUrl("");
    setIsFormOpen(true);
  };

  const openEditForm = (inv: Invention) => {
    setEditingId(inv.invention_id);
    setFormName(inv.invention_name);
    setFormTeam(inv.team_name);
    setFormBoothId(inv.booth_id);
    setFormCategoryId(inv.category_id);
    setFormDesc(inv.description);
    setFormImageUrl(inv.image_url || "");
    setIsFormOpen(true);
  };

  const handleImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setFormImageUrl(dataUrl);
      showToast("อัปโหลดและย่อขนาดรูปภาพเรียบร้อยแล้ว");
    } catch {
      showToast("ไม่สามารถอ่านไฟล์รูปภาพได้ กรุณาลองไฟล์อื่น");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const duplicateBoothInvention = useMemo(() => {
    const existing = inventionByBooth[formBoothId];
    if (!existing) return null;
    if (editingId !== null && existing.invention_id === editingId) return null;
    return existing;
  }, [inventionByBooth, formBoothId, editingId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);

    const categoryId = Number(formCategoryId);

    try {
      if (supabase && source === "supabase") {
        if (editingId !== null) {
          const { data, error } = await supabase
            .from("inventions")
            .update({
              invention_name: formName.trim(),
              team_name: formTeam.trim(),
              booth_id: formBoothId,
              category_id: categoryId,
              description: formDesc.trim(),
              image_url: formImageUrl.trim(),
              updated_by: currentAdmin?.admin_id || null,
              updated_at: new Date().toISOString(),
            })
            .eq("invention_id", editingId)
            .select()
            .single();

          if (!error && data) {
            setInventions((prev) =>
              prev.map((item) => (item.invention_id === editingId ? data : item))
            );
            showToast("อัปเดตข้อมูลสิ่งประดิษฐ์บน Supabase เรียบร้อย");
          } else if (error) {
            showToast(`บันทึกไม่สำเร็จ: ${error.message}`);
            return;
          }
        } else {
          const { data, error } = await supabase
            .from("inventions")
            .insert({
              invention_name: formName.trim(),
              team_name: formTeam.trim(),
              booth_id: formBoothId,
              category_id: categoryId,
              description: formDesc.trim(),
              image_url: formImageUrl.trim(),
              updated_by: currentAdmin?.admin_id || null,
            })
            .select()
            .single();

          if (!error && data) {
            setInventions((prev) => [...prev, data]);
            showToast("เพิ่มสิ่งประดิษฐ์ใหม่ลง Supabase เรียบร้อย");
          } else if (error) {
            showToast(`บันทึกไม่สำเร็จ: ${error.message}`);
            return;
          }
        }
      } else {
        let updated: Invention[];
        if (editingId !== null) {
          updated = inventions.map((item) =>
            item.invention_id === editingId
              ? {
                  ...item,
                  invention_name: formName.trim(),
                  team_name: formTeam.trim(),
                  booth_id: formBoothId,
                  category_id: categoryId,
                  description: formDesc.trim(),
                  image_url: formImageUrl.trim(),
                  updated_at: new Date().toISOString(),
                }
              : item
          );
          showToast("อัปเดตข้อมูลสิ่งประดิษฐ์เรียบร้อย (โหมดทดลอง)");
        } else {
          const nextId =
            inventions.reduce((max, i) => Math.max(max, i.invention_id), 0) + 1;
          const newItem: Invention = {
            invention_id: nextId,
            invention_name: formName.trim(),
            team_name: formTeam.trim(),
            booth_id: formBoothId,
            category_id: categoryId,
            description: formDesc.trim(),
            image_url: formImageUrl.trim(),
            updated_at: new Date().toISOString(),
          };
          updated = [...inventions, newItem];
          showToast("เพิ่มสิ่งประดิษฐ์ใหม่เรียบร้อย (โหมดทดลอง)");
        }
        setInventions(updated);
        saveLocalInventions(updated);
      }

      setIsFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("ต้องการลบข้อมูลสิ่งประดิษฐ์นี้ใช่หรือไม่?")) return;

    if (supabase && source === "supabase") {
      const { error } = await supabase
        .from("inventions")
        .delete()
        .eq("invention_id", id);
      if (!error) {
        setInventions((prev) => prev.filter((i) => i.invention_id !== id));
        showToast("ลบข้อมูลสิ่งประดิษฐ์เรียบร้อย");
      }
    } else {
      const updated = inventions.filter((i) => i.invention_id !== id);
      setInventions(updated);
      saveLocalInventions(updated);
      showToast("ลบข้อมูลสิ่งประดิษฐ์เรียบร้อย (โหมดทดลอง)");
    }
  };

  // ================= LOGIN VIEW =================
  if (!currentAdmin) {
    return (
      <div className="min-h-screen bg-cream-100 dark:bg-[#151311] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-lg p-6 sm:p-8 space-y-6 animate-menu-pop">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-md">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-stone-900 dark:text-white">
              ระบบผู้ดูแลงานนิทรรศการ
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              จัดการข้อมูลสิ่งประดิษฐ์และบูธ อาคาร 107 ปี
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                ชื่อผู้ใช้ (Username)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="กรอกชื่อผู้ใช้"
                autoComplete="username"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                รหัสผ่าน (Password)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                autoComplete="current-password"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm active:scale-[0.98] transition disabled:opacity-50"
            >
              {loggingIn ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบแอดมิน"}
            </button>
          </form>

          <div className="text-center pt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              กลับไปหน้าผู้เข้าชมงาน
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ================= ADMIN DASHBOARD =================
  return (
    <div className="min-h-screen bg-cream-100 dark:bg-[#151311] pb-12">
      <header className="bg-gradient-to-r from-[#7c1d0f] via-[#9c2a15] to-[#bc3f1d] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center active:scale-90 transition"
              title="กลับไปหน้าผู้เข้าชม"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-bold">
                ศูนย์ควบคุมผู้ดูแลระบบ (Admin Panel)
              </h1>
              <p className="text-xs text-amber-100/90">
                ผู้ใช้: {currentAdmin.username} • อาคาร 107 ปี
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/15 border border-white/20 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              {isSupabaseConfigured && source === "supabase"
                ? "เชื่อมต่อ Supabase แล้ว"
                : "โหมดทดลอง (Local)"}
            </span>
            <button
              type="button"
              onClick={openMainQrModal}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              QR เว็บหลัก
            </button>
            <button
              type="button"
              onClick={openAccountModal}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
            >
              <KeyRound className="w-3.5 h-3.5" />
              เปลี่ยนรหัสผ่าน
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              ออก
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Stats with Count-Up */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800 shadow-sm">
            <p className="text-xs text-stone-500">สิ่งประดิษฐ์ทั้งหมด</p>
            <CountUp
              value={inventions.length}
              className="block text-2xl font-bold text-stone-900 dark:text-white mt-1"
            />
          </div>
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800 shadow-sm">
            <p className="text-xs text-stone-500">บูธที่มีข้อมูลแล้ว</p>
            <CountUp
              value={occupiedBoothCount}
              className="block text-2xl font-bold text-emerald-600 mt-1"
            />
          </div>
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800 shadow-sm">
            <p className="text-xs text-stone-500">บูธที่ยังว่าง</p>
            <CountUp
              value={Math.max(0, booths.length - occupiedBoothCount)}
              className="block text-2xl font-bold text-amber-600 mt-1"
            />
          </div>
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800 shadow-sm">
            <p className="text-xs text-stone-500">บูธทั้งหมดในผัง</p>
            <CountUp
              value={booths.length}
              className="block text-2xl font-bold text-brand-600 mt-1"
            />
          </div>
        </div>

        {/* 84-Booth Progress Bar */}
        <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-800 dark:text-stone-100">
              ความคืบหน้าการลงข้อมูลบูธนิทรรศการ
            </span>
            <span className="font-bold text-brand-600 dark:text-amber-300">
              {occupiedBoothCount} / {booths.length} บูธ (
              {booths.length > 0
                ? Math.round((occupiedBoothCount / booths.length) * 100)
                : 0}
              %)
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-cream-100 dark:bg-stone-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 via-amber-500 to-emerald-500 transition-all duration-700 ease-out"
              style={{
                width: `${
                  booths.length > 0
                    ? Math.max(
                        occupiedBoothCount > 0 ? 3 : 0,
                        Math.round((occupiedBoothCount / booths.length) * 100)
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        {/* View Switcher + Add Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-2xl bg-white dark:bg-[#221f1c] border border-cream-200 dark:border-stone-800 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveTab("map")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
                activeTab === "map"
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-stone-600 dark:text-stone-300 hover:text-stone-900"
              }`}
            >
              <MapIcon className="w-4 h-4" />
              แผนผังบูธละเอียด
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("table")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
                activeTab === "table"
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-stone-600 dark:text-stone-300 hover:text-stone-900"
              }`}
            >
              <TableIcon className="w-4 h-4" />
              ตารางรายการ ({inventions.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => openAddForm()}
            className="btn-shine px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            เพิ่มสิ่งประดิษฐ์
          </button>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 p-6 space-y-4">
            <div className="h-6 w-1/3 rounded-lg animate-shimmer" />
            <div className="h-72 w-full rounded-2xl animate-shimmer" />
          </div>
        ) : activeTab === "map" ? (
          <AdminBoothMap
            booths={booths}
            categories={categories}
            inventions={inventions}
            onAddAtBooth={(bId) => openAddForm(bId)}
            onEditInvention={openEditForm}
            onDeleteInvention={handleDelete}
            onOpenBoothQr={openBoothQrModal}
          />
        ) : (
          <div className="space-y-4 animate-fade-slide-up">
            {/* Search bar for table */}
            <div className="flex items-center gap-2 bg-white dark:bg-[#221f1c] rounded-xl px-3 py-2 border border-cream-200 dark:border-stone-800 max-w-md">
              <Search className="w-4 h-4 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อสิ่งประดิษฐ์, รหัสบูธ, หรือทีม..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-[#221f1c] rounded-2xl border border-cream-200 dark:border-stone-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-cream-50 dark:bg-stone-900/70 border-b border-cream-200 dark:border-stone-800 text-xs text-stone-500">
                    <tr>
                      <th className="py-3 px-4">บูธ</th>
                      <th className="py-3 px-4">ชื่อสิ่งประดิษฐ์</th>
                      <th className="py-3 px-4 hidden md:table-cell">
                        หมวดหมู่สิ่งประดิษฐ์
                      </th>
                      <th className="py-3 px-4 hidden sm:table-cell">
                        ทีม/สถานศึกษา
                      </th>
                      <th className="py-3 px-4 text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200 dark:divide-stone-800">
                    {filteredInventions.map((inv) => {
                      const cat = categoryMap[inv.category_id] || categories[0];
                      return (
                        <tr
                          key={inv.invention_id}
                          className="hover:bg-cream-50/70 dark:hover:bg-stone-800/40"
                        >
                          <td className="py-3 px-4">
                            <span
                              className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-bold"
                              style={{
                                backgroundColor: cat.bg_light,
                                color: cat.text_dark,
                              }}
                            >
                              {inv.booth_id}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-stone-900 dark:text-stone-100">
                              {inv.invention_name}
                            </p>
                            <p className="text-[11px] text-stone-400 mt-0.5">
                              {formatRelativeThaiTime(inv.updated_at)}
                            </p>
                          </td>
                          <td className="py-3 px-4 hidden md:table-cell text-xs text-stone-600 dark:text-stone-400">
                            {cat.icon} {cat.category_name}
                          </td>
                          <td className="py-3 px-4 hidden sm:table-cell text-xs text-stone-600 dark:text-stone-400">
                            {inv.team_name}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  openBoothQrModal(
                                    inv.booth_id,
                                    inv.invention_name
                                  )
                                }
                                className="p-2 rounded-lg bg-cream-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-brand-100 hover:text-brand-700 active:scale-90 transition"
                                title="QR Code บูธนี้"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditForm(inv)}
                                className="p-2 rounded-lg bg-cream-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-brand-100 hover:text-brand-700 active:scale-90 transition"
                                title="แก้ไข"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(inv.invention_id)}
                                className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 active:scale-90 transition"
                                title="ลบ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ================= FLOATING TOAST NOTIFICATION ================= */}
      {statusMessage && (
        <div className="fixed bottom-6 right-4 z-50 max-w-xs sm:max-w-sm rounded-2xl bg-stone-900/95 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-3 text-xs font-semibold shadow-xl flex items-center gap-2 animate-toast-pop">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* ================= ADD / EDIT INVENTION MODAL ================= */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-menu-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-cream-200 dark:border-stone-800">
              <h2 className="font-bold text-base">
                {editingId !== null
                  ? "แก้ไขข้อมูลสิ่งประดิษฐ์"
                  : "เพิ่มสิ่งประดิษฐ์ใหม่"}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 rounded-full bg-cream-100 dark:bg-stone-800 flex items-center justify-center active:scale-90 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-5 space-y-4 overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">
                  ชื่อสิ่งประดิษฐ์ *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  placeholder="เช่น เครื่องรดน้ำอัจฉริยะ"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    รหัสบูธ *
                  </label>
                  <select
                    value={formBoothId}
                    onChange={(e) => setFormBoothId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                  >
                    {booths.map((b) => {
                      const existing = inventionByBooth[b.booth_id];
                      const isSelf =
                        existing &&
                        editingId !== null &&
                        existing.invention_id === editingId;
                      const statusLabel = existing
                        ? isSelf
                          ? "บูธปัจจุบัน"
                          : `มีข้อมูลแล้ว: ${existing.invention_name.slice(0, 14)}`
                        : "ว่าง";
                      return (
                        <option key={b.booth_id} value={b.booth_id}>
                          {b.booth_id} (โซน {b.zone_code}) — {statusLabel}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    หมวดหมู่สิ่งประดิษฐ์ *
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.icon} {c.category_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Duplicate booth warning */}
              {duplicateBoothInvention && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    คำเตือน: บูธ <strong>{formBoothId}</strong> มีสิ่งประดิษฐ์{" "}
                    <strong>&ldquo;{duplicateBoothInvention.invention_name}&rdquo;</strong>{" "}
                    อยู่แล้ว แนะนำให้เลือกบูธที่ขึ้นว่า <strong>ว่าง</strong>
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  ทีม / สถานศึกษา
                </label>
                <input
                  type="text"
                  value={formTeam}
                  onChange={(e) => setFormTeam(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  รายละเอียดโดยย่อ
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="อธิบายหลักการทำงานและจุดเด่นของสิ่งประดิษฐ์..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              {/* Image Upload from Device + Optional URL */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  รูปภาพสิ่งประดิษฐ์ (เลือกจากเครื่อง/มือถือ หรือวางลิงก์ URL)
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="px-3.5 py-2 rounded-xl bg-brand-50 dark:bg-stone-800 text-brand-700 dark:text-amber-300 border border-brand-200 dark:border-stone-700 hover:bg-brand-100 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage
                      ? "กำลังบีบอัดรูป..."
                      : "เลือกรูปจากเครื่อง/มือถือ"}
                  </button>
                  {formImageUrl && (
                    <button
                      type="button"
                      onClick={() => setFormImageUrl("")}
                      className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-semibold active:scale-95 transition"
                    >
                      ลบรูปภาพ
                    </button>
                  )}
                </div>

                {formImageUrl && (
                  <div className="relative rounded-2xl overflow-hidden border border-cream-200 dark:border-stone-700 bg-cream-50 dark:bg-stone-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formImageUrl}
                      alt="ตัวอย่างรูปภาพสิ่งประดิษฐ์"
                      className="w-full h-36 object-cover"
                    />
                  </div>
                )}

                <input
                  type="text"
                  value={formImageUrl.startsWith("data:") ? "" : formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="หรือวางลิงก์รูปภาพ https://... (ไม่บังคับ)"
                  className="w-full px-3.5 py-2 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-xs focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-cream-100 dark:bg-stone-800 text-xs font-semibold active:scale-95 transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold active:scale-95 transition disabled:opacity-50"
                >
                  {saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= ACCOUNT SETTINGS MODAL ================= */}
      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsAccountModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-2xl overflow-hidden animate-menu-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-cream-200 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-brand-600" />
                <h2 className="font-bold text-base">
                  เปลี่ยนชื่อผู้ใช้และรหัสผ่าน
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(false)}
                className="w-8 h-8 rounded-full bg-cream-100 dark:bg-stone-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateAccount} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  รหัสผ่านเดิม *
                </label>
                <input
                  type="password"
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  required
                  placeholder="กรอกรหัสผ่านปัจจุบัน"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  ชื่อผู้ใช้ใหม่ (Username) *
                </label>
                <input
                  type="text"
                  value={newUsernameInput}
                  onChange={(e) => setNewUsernameInput(e.target.value)}
                  required
                  placeholder="กรอกชื่อผู้ใช้ใหม่"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  รหัสผ่านใหม่ *
                </label>
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  required
                  minLength={4}
                  placeholder="อย่างน้อย 4 ตัวอักษร"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  ยืนยันรหัสผ่านใหม่ *
                </label>
                <input
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  required
                  minLength={4}
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              {accountError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                  {accountError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-cream-100 dark:bg-stone-800 text-xs font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {savingAccount ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= QR CODE MODAL ================= */}
      <QrCodeModal
        isOpen={qrModal.isOpen}
        title={qrModal.title}
        subtitle={qrModal.subtitle}
        targetUrl={qrModal.targetUrl}
        fileName={qrModal.fileName}
        onClose={() => setQrModal((prev) => ({ ...prev, isOpen: false }))}
        onCopied={showToast}
      />
    </div>
  );
}
