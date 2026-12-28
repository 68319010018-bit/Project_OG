"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import {
  fetchAllExhibitionData,
  isSupabaseConfigured,
  saveLocalInventions,
  supabase,
} from "@/lib/supabase";
import { BOOTHS, CATEGORIES, INITIAL_INVENTIONS } from "@/data/mockData";
import { Booth, Category, Invention } from "@/types/database";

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
  const [search, setSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Invention Modal form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState("");
  const [formTeam, setFormTeam] = useState("วิทยาลัยเทคนิคนครศรีธรรมราช");
  const [formBoothId, setFormBoothId] = useState("A01");
  const [formCategoryId, setFormCategoryId] = useState<number>(1);
  const [formDesc, setFormDesc] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  // Account settings modal state (Change Username & Password)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newUsernameInput, setNewUsernameInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [accountError, setAccountError] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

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
    fetchAllExhibitionData().then((res) => {
      setCategories(res.categories);
      setBooths(res.booths);
      setInventions(res.inventions);
      setSource(res.source);
    });
  }, []);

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
    setTimeout(() => setStatusMessage(""), 3500);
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
          // Fallback only if admins RLS policy isn't set yet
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

      // Offline / Demo mode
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
        // Verify current password against Supabase admins table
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

  const openAddForm = () => {
    setEditingId(null);
    setFormName("");
    setFormTeam("วิทยาลัยเทคนิคนครศรีธรรมราช");
    setFormBoothId(booths[0]?.booth_id || "A01");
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
        <div className="w-full max-w-md bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-lg p-6 sm:p-8 space-y-6">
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
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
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
    <div className="min-h-screen bg-cream-100 dark:bg-[#151311]">
      <header className="bg-gradient-to-r from-[#7c1d0f] via-[#9c2a15] to-[#bc3f1d] text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
              title="กลับไปหน้าผู้เข้าชม"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-bold">
                จัดการสิ่งประดิษฐ์ (Admin Panel)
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
              onClick={openAccountModal}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <KeyRound className="w-3.5 h-3.5" />
              เปลี่ยนรหัสผ่าน
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              ออก
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {statusMessage && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800">
            <p className="text-xs text-stone-500">จำนวนสิ่งประดิษฐ์</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white mt-1">
              {inventions.length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800">
            <p className="text-xs text-stone-500">บูธทั้งหมดในผัง</p>
            <p className="text-2xl font-bold text-brand-600 mt-1">
              {booths.length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800">
            <p className="text-xs text-stone-500">ประเภท / โซน</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white mt-1">
              {categories.length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#221f1c] rounded-2xl p-4 border border-cream-200 dark:border-stone-800">
            <p className="text-xs text-stone-500">บูธที่ยังว่าง</p>
            <p className="text-2xl font-bold text-stone-900 dark:text-white mt-1">
              {Math.max(0, booths.length - inventions.length)}
            </p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-white dark:bg-[#221f1c] rounded-xl px-3 py-2 border border-cream-200 dark:border-stone-800 flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อสิ่งประดิษฐ์, รหัสบูธ, หรือทีม..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            เพิ่มสิ่งประดิษฐ์
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#221f1c] rounded-2xl border border-cream-200 dark:border-stone-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 dark:bg-stone-900/70 border-b border-cream-200 dark:border-stone-800 text-xs text-stone-500">
                <tr>
                  <th className="py-3 px-4">บูธ</th>
                  <th className="py-3 px-4">ชื่อสิ่งประดิษฐ์</th>
                  <th className="py-3 px-4 hidden md:table-cell">หมวดหมู่สิ่งประดิษฐ์</th>
                  <th className="py-3 px-4 hidden sm:table-cell">ทีม/สถานศึกษา</th>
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
                      <td className="py-3 px-4 font-semibold text-stone-900 dark:text-stone-100">
                        {inv.invention_name}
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
                            onClick={() => openEditForm(inv)}
                            className="p-2 rounded-lg bg-cream-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-brand-100 hover:text-brand-700 transition"
                            title="แก้ไข"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(inv.invention_id)}
                            className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 transition"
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
      </main>

      {/* Add/Edit Invention Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-2xl overflow-hidden"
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
                className="w-8 h-8 rounded-full bg-cream-100 dark:bg-stone-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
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
                    {booths.map((b) => (
                      <option key={b.booth_id} value={b.booth_id}>
                        {b.booth_id} (โซน {b.zone_code})
                      </option>
                    ))}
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

              <div>
                <label className="block text-xs font-semibold mb-1">
                  ลิงก์รูปภาพ (Image URL — ไม่บังคับ)
                </label>
                <input
                  type="url"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 dark:bg-stone-900 border border-cream-200 dark:border-stone-700 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-cream-100 dark:bg-stone-800 text-xs font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Account Settings Modal (Change Username & Password) */}
      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsAccountModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#221f1c] rounded-3xl border border-cream-200 dark:border-stone-800 shadow-2xl overflow-hidden"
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
    </div>
  );
}
