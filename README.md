# Project_OG — ระบบจัดหาสิ่งประดิษฐ์ (อาคาร 107 ปี)
**วิทยาลัยเทคนิคนครศรีธรรมราช**

## โครงสร้างโปรเจกต์
- `src/app/page.tsx` — หน้าหลักผู้เข้าชมงาน (Mobile + Desktop Responsive ตาม Figma)
- `src/app/admin/page.tsx` — หน้าแอดมินจัดการข้อมูลสิ่งประดิษฐ์และบูธ (`/admin`)
- `src/components/BoothMap.tsx` — แผนผัง Interactive 84 บูธ 7 โซน (A–G) พร้อมซูมและเส้นประนำทางจากทางเข้า
- `src/components/FinderApp.tsx` — หน้าค้นหา, ตัวกรอง 7 ประเภท/โซน, โหมดกลางวัน/กลางคืน
- `src/components/InventionDetailModal.tsx` — หน้ารายละเอียดสิ่งประดิษฐ์และจุดลงทะเบียนใกล้เคียง
- `src/data/mockData.ts` — พิกัด 84 บูธครบทุกโซน (A=22, B=11, C=8, D=11, E=8, F=20, G=4) และข้อมูลตัวอย่าง
- `supabase/schema.sql` — ไฟล์ SQL สร้างตารางตาม ER Diagram (`categories`, `booths`, `inventions`, `admins`) + Seed 84 บูธ

## วิธีรันในเครื่อง (Local Development)
1. ติดตั้ง [Node.js LTS](https://nodejs.org/) (ถ้ายังไม่มีในเครื่อง)
2. เปิด Terminal ในโฟลเดอร์ `Project_OG` แล้วรัน:
   ```bash
   npm install
   npm run dev
   ```
3. เปิดเบราว์เซอร์ไปที่:
   - หน้าผู้เข้าชมงาน: `http://localhost:3000`
   - หน้าแอดมิน: `http://localhost:3000/admin` (ทดลองเข้าสู่ระบบด้วย `admin` / `admin1234`)

## วิธีเชื่อมต่อฐานข้อมูล Supabase (Cloud)
1. สร้างโปรเจกต์ใหม่ที่ [supabase.com](https://supabase.com)
2. ไปที่ **SQL Editor** แล้วคัดลอกโค้ดทั้งหมดจากไฟล์ `supabase/schema.sql` ไปกด **Run**
3. ไปที่ **Project Settings > API** แล้วคัดลอก `Project URL` และ `anon public key`
4. คัดลอกไฟล์ `.env.example` เป็น `.env.local` แล้วใส่ค่าทั้งสองลงไป
5. รีสตาร์ต `npm run dev` — ระบบจะเปลี่ยนจากโหมดทดลองเป็นเชื่อมต่อฐานข้อมูล Cloud อัตโนมัติ

## วิธีอัปขึ้นโฮส (Vercel)
1. อัปโหลดโฟลเดอร์ `Project_OG` ขึ้น GitHub
2. เชื่อมต่อ Repo ใน [vercel.com](https://vercel.com)
3. เพิ่ม Environment Variables (`NEXT_PUBLIC_SUPABASE_URL` และ `NEXT_PUBLIC_SUPABASE_ANON_KEY`) แล้วกด **Deploy**
