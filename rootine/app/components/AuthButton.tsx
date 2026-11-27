"use client"
import { useState, useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { signInWithGoogle, signOut } from "@/lib/auth";

// Taruh <AuthButton /> di header, di dekat tulisan "Halo, ..."
export default function AuthButton() {

  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // user yang sedang login saat halaman dibuka
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    // update otomatis kalau login / logout
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSignIn() {    
    try {
      await signInWithGoogle();
    } catch (e) {
      console.log(e instanceof Error ? e.message : e);
    }
  }

  async function handleSignOut() {
    await signOut();
    window.location.reload();
  }

  // udah login pakai Google (bukan user anonim)
  if (user !== null && user.is_anonymous !== true) {
    const name = user.user_metadata?.full_name ?? user.email;
    return (
      <div className="flex items-center gap-2 text-sm">
        <span>{name}</span>
        <button onClick={handleSignOut} className="border px-3 py-1">Sign out</button>
      </div>
    );
  }

  // Belum login, atau masih user anonim
  return (
    <button onClick={handleSignIn} className="border px-3 py-1 text-sm">
      Sign in with Google
    </button>
  );
}