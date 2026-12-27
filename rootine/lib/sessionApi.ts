import { supabase } from "@/lib/supabase";

export type RhythmItem = { bucket: string; seconds: number };
export type RecapItem = {
  session_id: string;
  title: string;
  seconds: number;
  started_at: string;
};
export type SummaryData = {
  range_start: string;
  range_end: string;
  total_sec: number;
  sessions_finished: number;
  rhythm: RhythmItem[];
  recap: RecapItem[];
};
export type Range = "day" | "week" | "month" | "year";

// Bikin user anonim kalau belum login (butuh "Allow anonymous sign-ins" aktif).
// Nanti kalau login beneran udh ada, fungsi ini bisa dihapus.
export async function ensureLogin() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw new Error(error.message);
  }
}

// Panggil waktu timer mulai dari waktu penuh. Return session_id.
export async function startSession(plannedSec: number, note?: string): Promise<string> {
  await ensureLogin();
  const { data, error } = await supabase.rpc("start_session", {
    p_planned_sec: plannedSec,
    p_note: note ?? null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

// Panggil waktu timer habis.
export async function finishSession(sessionId: string) {
  const { error } = await supabase.rpc("finish_session", { p_session_id: sessionId });
  if (error) throw new Error(error.message);
}

// Panggil waktu tombol Stop ditekan sebelum waktu habis.
export async function stopSession(sessionId: string) {
  const { error } = await supabase.rpc("stop_session", { p_session_id: sessionId });
  if (error) throw new Error(error.message);
}

// Data halaman Summary. date = "YYYY-MM-DD"
export async function getSummary(range: Range, date: string): Promise<SummaryData> {
  await ensureLogin();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { data, error } = await supabase.rpc("get_summary", {
    p_range: range,
    p_date: date,
    p_tz: tz,
  });
  if (error) throw new Error(error.message);
  return data as SummaryData;
}