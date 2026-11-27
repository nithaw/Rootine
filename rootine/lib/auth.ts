import { supabase } from "@/lib/supabase";

// Buka halaman login Google. Setelah berhasil, user dikembalikan ke halaman yang sama.
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.href },
  });
  if (error) throw new Error(error.message);
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

// opsional:: sambungkan Google ke user anonim yang sedang aktif,
// supaya data sesi yang sudah ada tidak hilang.
// Butuh "Enable manual linking" aktif di Authentication > Sign In / Providers. ( jadi biar data kita gak hilang)
export async function linkGoogle() {
  const { error } = await supabase.auth.linkIdentity({
    provider: "google",
    options: { redirectTo: window.location.href },
  });
  if (error) throw new Error(error.message);
}