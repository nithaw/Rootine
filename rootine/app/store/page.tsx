"use client"
import { useState } from "react";
import Link from "next/link";

// Data dummy. TODO (backend): ganti dengan data dari Supabase kalau tabel coin sudah ada.
const companions = [
  { id: "1", name: "Caro" },
  { id: "2", name: "Pipi" },
  { id: "3", name: "Loba" },
  { id: "4", name: "Nipi" },
  { id: "5", name: "Bawa" },
  { id: "6", name: "Caro" },
];

export default function Store() {

  const [coins, setCoins] = useState(50);          // TODO (backend): ambil dari database
  const [tab, setTab] = useState("collection");    // "collection" atau "shop"
  const [selectedId, setSelectedId] = useState("1");

  // TODO (backend): simpan pilihan ke database di sini
  function handleSelect(id: string) {
    setSelectedId(id);
  }

  const selected = companions.find((c) => c.id === selectedId) || companions[0];

  return (
      <div className="h-screen overflow-hidden flex flex-col bg-[#F6F9F2] text-[#263B2E]">
    
       {/* HEADER RARGHHHHHHHHH */}
        <header className="w-full shrink-0 px-8 md:px-20 py-4 flex items-center justify-between">

         {/* LOGO */}
          <div className="flex items-center gap-3"> 
            <h1 className="text-2xl font-bold tracking-tight">rootine</h1>
          </div>

          {/* Nav tabs */}
          <nav className="hidden md:flex items-center gap-2 text-sm">
            <Link href="/" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Timer</Link>
            <Link href="/summary" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Summary</Link>
            <Link href="/store" className="px-5 py-2 rounded-full bg-[#E6EEDD] text-[#3F6F4F] font-semibold">Store</Link>
          </nav>

          {/* User */}
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="hidden sm:inline">Halo, Megan</span>
          </div>

        </header>


        {/* main content */}
        <main className="flex-1 min-h-0 overflow-hidden px-8 md:px-20 pb-6 grid grid-cols-[1fr_320px] gap-6">

          {/* KIRI */}
          <section className="min-h-0 flex flex-col">

            <h2 className="text-3xl mb-3">Customize Your Companion</h2>

            <div className="flex items-center justify-between mb-3">
              <div className="flex gap-2">
                <button onClick={() => setTab("collection")} className="border px-3 py-1">
                  Collection {tab === "collection" ? "*" : ""}
                </button>
                <button onClick={() => setTab("shop")} className="border px-3 py-1">
                  Shop {tab === "shop" ? "*" : ""}
                </button>
              </div>
              <div className="border px-3 py-1">Coins {coins}</div>
            </div>

            {tab === "collection" && (
              <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-2 gap-3">
                {companions.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleSelect(c.id)}
                    className="min-h-0 border p-3 flex flex-col text-left"
                  >
                    <span className="text-xs">PLANT COLLECTION {c.id === selectedId ? "[x]" : "[ ]"}</span>
                    <span className="flex-1 min-h-0 flex items-center justify-center">[image]</span>
                    <span className="font-bold">{c.name}</span>
                    <span className="text-xs">Grows deeper the longer you focus.</span>
                  </button>
                ))}
              </div>
            )}

            {tab === "shop" && (
              <div className="flex-1 min-h-0 border flex items-center justify-center">
                Shop 
              </div>
            )}

            <p className="text-xs mt-3">Your choice will automatically be shown on the timer page.</p>

          </section>


          {/* KANAN: preview */}
          <aside className="min-h-0 border p-4 flex flex-col items-center text-center">

            <p className="w-full text-left">Preview</p>
            <p className="text-xs">YOUR FOCUS COMPANION</p>

            <div className="flex-1 min-h-0 flex items-center justify-center">[image: {selected.name}]</div>

            <p className="text-5xl">25:00</p>
            <p className="text-xs">Focus · 25 mins</p>

            <p className="font-bold mt-3">{selected.name}</p>
            <p className="text-xs">Chosen</p>

            <Link href="/" className="border w-full py-2 mt-3">Go to Timer</Link>

          </aside>

        </main>

    </div>
  );
}