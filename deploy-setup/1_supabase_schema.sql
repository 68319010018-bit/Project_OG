-- =============================================================================
-- ไฟล์ที่ 1: นำไปวางใน Supabase -> SQL Editor -> กด Run
-- Project_OG: ระบบจัดหาสิ่งประดิษฐ์ อาคาร 107 ปี วิทยาลัยเทคนิคนครศรีธรรมราช
-- =============================================================================

-- 1. ตาราง CATEGORIES (ประเภทสิ่งประดิษฐ์ 1-7 และโซน A-G)
CREATE TABLE IF NOT EXISTS public.categories (
  category_id INT PRIMARY KEY,
  category_name VARCHAR(255) NOT NULL,
  zone_code CHAR(1) NOT NULL UNIQUE,
  color_hex VARCHAR(16) NOT NULL,
  reg_desk VARCHAR(100) NOT NULL
);

-- 2. ตาราง BOOTHS (บูธทั้งหมด 84 บูธ พร้อมพิกัด pos_x, pos_y บนแผนผัง)
CREATE TABLE IF NOT EXISTS public.booths (
  booth_id VARCHAR(10) PRIMARY KEY,
  category_id INT NOT NULL REFERENCES public.categories(category_id) ON DELETE CASCADE,
  pos_x DOUBLE PRECISION NOT NULL,
  pos_y DOUBLE PRECISION NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active'
);

-- 3. ตาราง ADMINS (ผู้ดูแลระบบ)
CREATE TABLE IF NOT EXISTS public.admins (
  admin_id SERIAL PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL
);

-- 4. ตาราง INVENTIONS (ข้อมูลสิ่งประดิษฐ์)
CREATE TABLE IF NOT EXISTS public.inventions (
  invention_id SERIAL PRIMARY KEY,
  invention_name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  team_name VARCHAR(255) DEFAULT 'วิทยาลัยเทคนิคนครศรีธรรมราช',
  image_url VARCHAR(500) DEFAULT '',
  category_id INT NOT NULL REFERENCES public.categories(category_id) ON DELETE CASCADE,
  booth_id VARCHAR(10) NOT NULL REFERENCES public.booths(booth_id) ON DELETE CASCADE,
  updated_by INT REFERENCES public.admins(admin_id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- เปิดใช้งาน Row Level Security (RLS)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- ลบ Policy เก่าถ้ามี (เพื่อให้รันซ้ำได้ไม่ Error)
DROP POLICY IF EXISTS "Public read categories" ON public.categories;
DROP POLICY IF EXISTS "Public read booths" ON public.booths;
DROP POLICY IF EXISTS "Public read inventions" ON public.inventions;
DROP POLICY IF EXISTS "Allow insert inventions" ON public.inventions;
DROP POLICY IF EXISTS "Allow update inventions" ON public.inventions;
DROP POLICY IF EXISTS "Allow delete inventions" ON public.inventions;

-- Policy: ให้ผู้เข้าชมอ่านข้อมูลได้ทุกคนโดยไม่ต้องล็อกอิน
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Public read booths" ON public.booths FOR SELECT USING (true);
CREATE POLICY "Public read inventions" ON public.inventions FOR SELECT USING (true);

-- Policy: ให้หน้า /admin เพิ่ม แก้ไข ลบ ข้อมูลสิ่งประดิษฐ์ได้
CREATE POLICY "Allow insert inventions" ON public.inventions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update inventions" ON public.inventions FOR UPDATE USING (true);
CREATE POLICY "Allow delete inventions" ON public.inventions FOR DELETE USING (true);

-- =============================================================================
-- ข้อมูลตั้งต้น: 7 ประเภท (โซน A-G)
-- =============================================================================
INSERT INTO public.categories (category_id, category_name, zone_code, color_hex, reg_desk) VALUES
  (1, 'ประเภทที่ 1 ด้านพัฒนาคุณภาพชีวิต', 'A', '#6D5BD0', 'ฝั่งซ้าย (ลงทะเบียน 1–3)'),
  (2, 'ประเภทที่ 2 ด้านประกอบอาชีพ', 'B', '#16A3B8', 'ฝั่งซ้าย (ลงทะเบียน 1–3)'),
  (3, 'ประเภทที่ 3 ด้านผลิตภัณฑ์อาหารและสิ่งแวดล้อม', 'C', '#3B82F6', 'ฝั่งซ้าย (ลงทะเบียน 1–3)'),
  (4, 'ประเภทที่ 4 ด้านอนุรักษ์พลังงานและเทคโนโลยี', 'D', '#22A06B', 'ฝั่งขวา (ลงทะเบียน 4–7)'),
  (5, 'ประเภทที่ 5 ด้านพลังงานทดแทนและเกษตรอัจฉริยะ', 'E', '#C4A000', 'ฝั่งขวา (ลงทะเบียน 4–7)'),
  (6, 'ประเภทที่ 6 ด้านนวัตกรรมและซอฟต์แวร์', 'F', '#E68A2E', 'ฝั่งขวา (ลงทะเบียน 4–7)'),
  (7, 'ประเภทที่ 7 ด้านความปลอดภัยและบรรเทาสาธารณภัย', 'G', '#E05A47', 'ฝั่งขวา (ลงทะเบียน 4–7)')
ON CONFLICT (category_id) DO NOTHING;

-- =============================================================================
-- ข้อมูลตั้งต้น: 84 บูธ อาคาร 107 ปี (A=22, B=11, C=8, D=11, E=8, F=20, G=4)
-- =============================================================================
INSERT INTO public.booths (booth_id, category_id, pos_x, pos_y, status) VALUES
  ('A01', 1, 44, 502, 'active'), ('A02', 1, 44, 460, 'active'), ('A03', 1, 44, 418, 'active'),
  ('A04', 1, 44, 376, 'active'), ('A05', 1, 44, 334, 'active'), ('A06', 1, 44, 258, 'active'),
  ('A07', 1, 44, 216, 'active'), ('A08', 1, 44, 174, 'active'), ('A09', 1, 44, 132, 'active'),
  ('A10', 1, 118, 132, 'active'), ('A11', 1, 118, 174, 'active'), ('A12', 1, 118, 216, 'active'),
  ('A13', 1, 118, 258, 'active'), ('A14', 1, 118, 334, 'active'), ('A15', 1, 118, 376, 'active'),
  ('A16', 1, 118, 418, 'active'), ('A17', 1, 118, 460, 'active'), ('A18', 1, 118, 502, 'active'),
  ('A19', 1, 166, 502, 'active'), ('A20', 1, 166, 460, 'active'), ('A21', 1, 166, 418, 'active'),
  ('A22', 1, 166, 376, 'active'),
  ('B01', 2, 166, 258, 'active'), ('B02', 2, 166, 216, 'active'), ('B03', 2, 166, 174, 'active'),
  ('B04', 2, 166, 132, 'active'), ('B05', 2, 234, 132, 'active'), ('B06', 2, 234, 174, 'active'),
  ('B07', 2, 234, 216, 'active'), ('B08', 2, 234, 258, 'active'), ('B09', 2, 234, 334, 'active'),
  ('B10', 2, 234, 376, 'active'), ('B11', 2, 234, 418, 'active'),
  ('C01', 3, 282, 460, 'active'), ('C02', 3, 282, 418, 'active'), ('C03', 3, 282, 376, 'active'),
  ('C04', 3, 282, 334, 'active'), ('C05', 3, 282, 258, 'active'), ('C06', 3, 282, 216, 'active'),
  ('C07', 3, 282, 174, 'active'), ('C08', 3, 282, 132, 'active'),
  ('D01', 4, 390, 132, 'active'), ('D02', 4, 390, 174, 'active'), ('D03', 4, 390, 216, 'active'),
  ('D04', 4, 390, 258, 'active'), ('D05', 4, 390, 334, 'active'), ('D06', 4, 390, 376, 'active'),
  ('D07', 4, 390, 418, 'active'), ('D08', 4, 390, 460, 'active'), ('D09', 4, 390, 502, 'active'),
  ('D10', 4, 438, 132, 'active'), ('D11', 4, 438, 174, 'active'),
  ('E01', 5, 438, 216, 'active'), ('E02', 5, 438, 258, 'active'), ('E03', 5, 438, 334, 'active'),
  ('E04', 5, 438, 376, 'active'), ('E05', 5, 438, 418, 'active'), ('E06', 5, 438, 460, 'active'),
  ('E07', 5, 438, 502, 'active'), ('E08', 5, 506, 502, 'active'),
  ('F01', 6, 506, 460, 'active'), ('F02', 6, 506, 418, 'active'), ('F03', 6, 506, 376, 'active'),
  ('F04', 6, 506, 334, 'active'), ('F05', 6, 506, 258, 'active'), ('F06', 6, 506, 216, 'active'),
  ('F07', 6, 506, 174, 'active'), ('F08', 6, 506, 132, 'active'), ('F09', 6, 554, 132, 'active'),
  ('F10', 6, 554, 174, 'active'), ('F11', 6, 554, 216, 'active'), ('F12', 6, 554, 258, 'active'),
  ('F13', 6, 554, 334, 'active'), ('F14', 6, 554, 376, 'active'), ('F15', 6, 554, 418, 'active'),
  ('F16', 6, 554, 460, 'active'), ('F17', 6, 554, 502, 'active'), ('F18', 6, 622, 502, 'active'),
  ('F19', 6, 622, 460, 'active'), ('F20', 6, 622, 418, 'active'),
  ('G01', 7, 622, 258, 'active'), ('G02', 7, 622, 216, 'active'), ('G03', 7, 622, 174, 'active'),
  ('G04', 7, 622, 132, 'active')
ON CONFLICT (booth_id) DO NOTHING;

-- =============================================================================
-- ข้อมูลตั้งต้น: ผู้ดูแลระบบและสิ่งประดิษฐ์ตัวอย่าง
-- =============================================================================
INSERT INTO public.admins (username, password_hash, full_name) VALUES
  ('admin', 'admin1234', 'ผู้ดูแลระบบนิทรรศการ อาคาร 107 ปี')
ON CONFLICT (username) DO NOTHING;

INSERT INTO public.inventions (invention_name, description, team_name, category_id, booth_id) VALUES
  ('เครื่องรดน้ำอัจฉริยะ', 'ระบบรดน้ำต้นไม้อัตโนมัติควบคุมด้วยเซนเซอร์วัดความชื้นในดินและสั่งงานผ่านสมาร์ตโฟน', 'วิทยาลัยเทคนิคนครศรีธรรมราช', 1, 'A05'),
  ('ระบบตรวจวัดฝุ่น PM2.5', 'สถานีตรวจวัดคุณภาพอากาศขนาดกะทัดรัด แสดงค่าฝุ่น PM2.5 แบบเรียลไทม์พร้อมแจ้งเตือนผ่านแอป', 'วิทยาลัยเทคนิคนครศรีธรรมราช', 3, 'C08'),
  ('ตู้อบแห้งพลังงานแสงอาทิตย์', 'ตู้อบแห้งผลผลิตทางการเกษตรควบคุมอุณหภูมิอัตโนมัติด้วยพลังงานโซลาร์เซลล์', 'วิทยาลัยเทคนิคนครศรีธรรมราช', 5, 'E03'),
  ('อุปกรณ์แจ้งเตือนน้ำท่วม', 'เครื่องตรวจวัดระดับน้ำอัตโนมัติด้วยคลื่นอัลตราโซนิก ส่งสัญญาณเตือนภัยฉุกเฉินล่วงหน้า', 'วิทยาลัยเทคนิคนครศรีธรรมราช', 7, 'G02');
