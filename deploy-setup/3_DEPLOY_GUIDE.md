# คู่มือการนำเข้า Supabase และอัปขึ้นโฮส Vercel (Project_OG)

## ส่วนที่ 1: ตั้งค่าฐานข้อมูลบน Supabase (ฟรี)
1. เข้าเว็บไซต์ https://supabase.com แล้วกด **Start your project** (ล็อกอินด้วย GitHub หรือ Google ได้เลย)
2. กดปุ่ม **New Project**:
   - **Name:** ตั้งชื่อ เช่น `project-og-107`
   - **Database Password:** ตั้งรหัสผ่านฐานข้อมูล (จดเก็บไว้)
   - **Region:** เลือก **Southeast Asia (Singapore)** เพื่อความเร็วสูงสุดในไทย
   - กด **Create new project** แล้วรอประมาณ 1–2 นาที
3. สร้างตารางและข้อมูล 84 บูธ:
   - กดเมนู **SQL Editor** ทางแถบซ้าย → กด **New query**
   - เปิดไฟล์ `1_supabase_schema.sql` ในโฟลเดอร์ `deploy-setup` นี้
   - คัดลอกโค้ดทั้งหมด (`Ctrl+A` → `Ctrl+C`) ไปวางใน SQL Editor แล้วกดปุ่ม **Run**
   - ถ้าขึ้น **Success** แปลว่าสร้างครบ 4 ตาราง (`categories`, `booths`, `inventions`, `admins`) + 84 บูธ เรียบร้อย
   - สามารถกดเช็กที่เมนู **Table Editor** ทางซ้ายเพื่อดูตารางทั้งหมดได้
4. คัดลอกคีย์เชื่อมต่อ (API Keys):
   - ไปที่เมนู **Project Settings** (รูปฟันเฟืองล่างซ้าย) → เลือก **API** (หรือ **Data API / API Keys**)
   - คัดลอกเก็บไว้ 2 ค่า:
     1. **Project URL** (เช่น `https://abcdefgh.supabase.co`)
     2. **anon / public key** (ข้อความยาวๆ)

---

## ส่วนที่ 2: อัปโหลดขึ้นโฮส Vercel (ฟรี + ได้ลิงก์เว็บจริง + ติดตั้งเป็นแอปได้)

### วิธีที่ A: อัปผ่าน GitHub (แนะนำมากที่สุด)
1. เข้า https://github.com ล็อกอิน → กด **New repository** ตั้งชื่อ `Project_OG` → กด **Create repository**
2. อัปโหลดไฟล์ทั้งหมดในโฟลเดอร์ `C:\Users\chiwh\.gemini\antigravity\scratch\Project_OG` ขึ้น GitHub *(ไม่ต้องอัปโฟลเดอร์ `node_modules` และ `.next` — ไฟล์ `.gitignore` กันไว้ให้แล้ว)*
3. เข้า https://vercel.com ล็อกอินด้วย **Continue with GitHub**
4. กด **Add New... → Project** แล้วกด **Import** ที่โปรเจกต์ `Project_OG`
5. ก่อนกด Deploy ให้เปิดหัวข้อ **Environment Variables** แล้วเพิ่ม 2 ตัวแปร (อ้างอิงไฟล์ `2_env_template.txt`):
   - **Key:** `NEXT_PUBLIC_SUPABASE_URL` | **Value:** *(วาง Project URL จาก Supabase)*
   - **Key:** `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Value:** *(วาง anon public key จาก Supabase)*
6. กด **Deploy** รอประมาณ 1–2 นาที
7. เสร็จแล้วจะได้ลิงก์เว็บจริง เช่น `https://project-og.vercel.app`!

### วิธีที่ B: อัปตรงจากเครื่องด้วยคำสั่ง (ไม่ต้องใช้ GitHub)
1. เปิด PowerShell ในโฟลเดอร์ `C:\Users\chiwh\.gemini\antigravity\scratch\Project_OG`
2. รันคำสั่ง:
   ```powershell
   npx vercel
   ```
3. ล็อกอิน Vercel ตามหน้าจอที่เด้งขึ้นมา แล้วกด Enter ยืนยันค่าเริ่มต้น
4. เข้าหน้าเว็บ Vercel → โปรเจกต์ที่เพิ่งสร้าง → **Settings → Environment Variables** → ใส่ค่า `NEXT_PUBLIC_SUPABASE_URL` และ `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. กลับมารันคำสั่งอีกครั้งเพื่อเปิดใช้งาน Production:
   ```powershell
   npx vercel --prod
   ```

---

## ส่วนที่ 3: ตรวจสอบหลังอัปขึ้นโฮสสำเร็จ
1. เปิดลิงก์ `https://...vercel.app/admin` ล็อกอินด้วย `admin` / `admin1234`
2. ดูป้ายมุมขวาบนต้องขึ้นว่า **"เชื่อมต่อ Supabase แล้ว"**
3. ลองเพิ่มหรือแก้ไขสิ่งประดิษฐ์ 1 รายการ แล้วเปิด `https://...vercel.app` เพื่อเช็กว่าข้อมูลขึ้นตรงกัน
4. เปิดลิงก์บน **Google Chrome** (มือถือหรือคอมพิวเตอร์) จะเห็นปุ่ม **"ติดตั้งแอป"** บนหัวเว็บ กดเพื่อดาวน์โหลดเป็นแอปได้เลย
5. นำลิงก์ `https://...vercel.app` ไปสร้าง **QR Code** สำหรับแปะหน้างานอาคาร 107 ปีครับ!
