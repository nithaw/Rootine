"use client";
import { useEffect, useState } from "react";

export type Todo = { id: string; text: string; done: boolean };

// asked = popup hari ini sudah pernah ditutup, jadi tidak muncul otomatis lagi
type DayData = { date: string; tasks: Todo[]; asked: boolean };

const STORAGE_KEY = "rootine-todos";

// Tanggal LOKAL
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// list otomatis reset tiap hari
function loadToday(): DayData {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved?.date === todayKey() && Array.isArray(saved.tasks)) return saved;
  } catch {
    // data rusak / storage diblokir: mulai dari kosong
  }
  return { date: todayKey(), tasks: [], asked: false };
}

export function useDailyTodos() {
  // null = belum dibaca (localStorage tidak ada saat server render)
  const [data, setData] = useState<DayData | null>(null);

  // baca saat pertama buka, lalu cek apakah sudah ganti hari
  useEffect(() => {
    const sync = () =>
      setData((prev) => (prev?.date === todayKey() ? prev : loadToday()));

    sync();
    const interval = setInterval(sync, 30000);
    document.addEventListener("visibilitychange", sync);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // simpan setiap ada perubahan
  useEffect(() => {
    if (data === null) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage penuh / diblokir: list tetap jalan, cuma tidak tersimpan
    }
  }, [data]);

  function update(change: (day: DayData) => DayData) {
    setData((prev) => {
      if (prev === null) return prev;
      return change(prev.date === todayKey() ? prev : loadToday());
    });
  }

  return {
    loaded: data !== null,
    tasks: data?.tasks ?? [],
    asked: data?.asked ?? false,

    addTask(text: string) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
      update((day) => ({ ...day, tasks: [...day.tasks, { id, text, done: false }] }));
    },
    toggleTask(id: string) {
      update((day) => ({
        ...day,
        tasks: day.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },
    removeTask(id: string) {
      update((day) => ({ ...day, tasks: day.tasks.filter((t) => t.id !== id) }));
    },
    markAsked() {
      update((day) => ({ ...day, asked: true }));
    },
  };
}
