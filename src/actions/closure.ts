"use server";

import { db } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";
import { revalidatePath } from "next/cache";

export async function tutupBukuBulanan(expectedMonthYear?: string) {
  // 1. Dapatkan stat saat ini
  const statsRes = await db.execute("SELECT * FROM system_stats WHERE id = 1");
  const stats = statsRes.rows[0];
  
  if (!stats) {
    throw new Error("System stats tidak ditemukan");
  }

  const currentHrKg = Number(stats.current_hr_kg || 0);
  const currentMonthYear = String(stats.current_month_year || "");

  // Proteksi 1: Pastikan bulan yang akan ditutup sesuai dengan yang tampil di UI (cegah double-click / multi-tab)
  if (expectedMonthYear && currentMonthYear !== expectedMonthYear) {
    throw new Error(`Buku bulan ${expectedMonthYear} sudah ditutup sebelumnya. Silakan segarkan halaman.`);
  }

  // Proteksi 2: Cegah menutup buku kosong (0 kg)
  if (currentHrKg <= 0) {
    throw new Error("Tidak dapat menutup buku dengan total HR 0 kg. Pastikan sudah ada shift yang ditutup pada bulan ini.");
  }

  // Proteksi 3: Cek apakah bulan ini sudah ada di arsip monthly_closures
  const existingClosure = await db.execute({
    sql: `SELECT id FROM monthly_closures WHERE month_year = ? LIMIT 1`,
    args: [currentMonthYear],
  });
  if (existingClosure.rows.length > 0) {
    throw new Error(`Buku untuk bulan ${currentMonthYear} sudah pernah ditutup.`);
  }

  // Proteksi 4: Cooldown 60 detik antar penutupan buku untuk mencegah double-submit
  const recentClosure = await db.execute({
    sql: `SELECT month_year FROM monthly_closures WHERE (strftime('%s', 'now') - strftime('%s', closed_at)) < 60 LIMIT 1`,
  });
  if (recentClosure.rows.length > 0) {
    throw new Error("Tutup buku baru saja dilakukan beberapa detik lalu. Mohon tunggu sebentar dan segarkan halaman.");
  }

  // 2. Kalkulasi bulan selanjutnya (contoh "4-2026" menjadi "5-2026")
  let nextMonthYear = "1-2026"; // Fallback
  if (currentMonthYear.includes("-")) {
    const parts = currentMonthYear.split("-");
    let m = parseInt(parts[0], 10);
    let y = parseInt(parts[1], 10);
    
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
    nextMonthYear = `${m}-${y}`;
  } else {
    // Kalau format lama tidak sesuai, pakai default based on today
    const now = new Date();
    nextMonthYear = `${now.getMonth() + 1}-${now.getFullYear()}`;
  }

  // 3. Arsipkan ke monthly_closures & reset HR Mesin jadi 0 secara atomik
  const closureId = uuidv4();
  await db.batch([
    {
      sql: `INSERT INTO monthly_closures (id, month_year, total_hr_kg) VALUES (?, ?, ?)`,
      args: [closureId, currentMonthYear, currentHrKg],
    },
    {
      sql: `UPDATE system_stats SET current_hr_kg = 0, current_month_year = ? WHERE id = 1`,
      args: [nextMonthYear],
    },
  ]);

  revalidatePath("/");
  revalidatePath("/laporan-bulanan");
  return { success: true, nextMonthYear };
}
