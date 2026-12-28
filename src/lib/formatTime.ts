export function formatRelativeThaiTime(isoString?: string | null): string {
  if (!isoString) return "ยังไม่มีเวลาบันทึก";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "ยังไม่มีเวลาบันทึก";

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "อัปเดตเมื่อสักครู่";

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `อัปเดตเมื่อ ${diffMin} นาทีที่แล้ว`;

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `อัปเดตเมื่อ ${diffHour} ชม. ที่แล้ว`;

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `อัปเดตเมื่อ ${diffDay} วันที่แล้ว`;

  return date.toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
