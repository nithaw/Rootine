"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

// Data dummy
const companions = [
  { id: "1", name: "Caro", image: "/companion/Caro.png", desc: "Grows deeper the longer you focus. A perfect companion for deep work."},
  { id: "2", name: "Pipi", image: "/companion/Pipi.png", desc: "Grows deeper the longer you focus. A perfect companion for deep work." },
  { id: "3", name: "Loba", image: "/companion/Loba.png", desc: "Grows deeper the longer you focus. A perfect companion for deep work." },
  { id: "4", name: "Nipi", image: "/companion/Nipi.png", desc: "Grows deeper the longer you focus. A perfect companion for deep work." },
  { id: "5", name: "Bawa", image: "/companion/Bawa.png", desc: "Grows deeper the longer you focus. A perfect companion for deep work." },
];

export default function Store() {
  const [coins, setCoins] = useState(50); // TODO (backend): ambil dari database
  const [tab, setTab] = useState<"collection" | "shop">("collection");
  const [selectedId, setSelectedId] = useState("1");

  // TODO (backend): simpan pilihan ke database di sini
  function handleSelect(id: string) {
    setSelectedId(id);
  }

  const selected = companions.find((c) => c.id === selectedId) || companions[0];

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#F6F9F2] text-[#263B2E]">
      {/* header */}
      <header className="w-full shrink-0 px-8 md:px-20 py-4 flex items-center justify-between border-b border-[#E3EADB]">
        {/* logo */}
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">rootine</h1>
        </div>

        {/* navigation */}
        <nav className="hidden md:flex items-center gap-2 text-sm">
          <Link href="/" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Timer</Link>
          <Link href="/summary" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Summary</Link>
          <Link href="/store" className="px-5 py-2 rounded-full bg-[#E6EEDD] text-[#3F6F4F] font-semibold">Store</Link>
        </nav>

        {/* account */}
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span className="hidden sm:flex items-center gap-1 border border-[#D5DFCB] rounded-full px-3 py-1 text-xs">
            🔥 5  {/* TODO: Backend ambil dair database */}
          </span>
          <span className="hidden sm:inline">Halo, Megan</span>
          <div className="w-9 h-9 rounded-full bg-[#E6EEDD] flex items-center justify-center text-xs font-semibold text-[#3F6F4F]">
            JM
          </div>
        </div>
      </header>

      {/* main */}
      <main className={`flex-1 min-h-0 overflow-hidden px-8 md:px-20 py-6 grid gap-8 ${ tab === "collection" ? "grid-cols-[1fr_360px]" : "grid-cols-1" }`}>
        {/* left section */}
        <section className="min-h-0 flex flex-col">
          <h2 className="text-4xl font-medium mb-5">Customize Your Companion</h2>

          <div className="flex items-center justify-between mb-4">
            {/* navigation */}
            <div className="flex bg-[#E6EEDD] rounded-full p-1 text-sm">
              <button
                onClick={() => setTab("collection")}
                className={`px-5 py-1.5 rounded-full transition-colors ${
                  tab === "collection" ? "bg-white font-semibold shadow-sm" : "text-gray-500"
                }`}
              >
                Collection
              </button>
              <button
                onClick={() => setTab("shop")}
                className={`px-5 py-1.5 rounded-full transition-colors ${
                  tab === "shop" ? "bg-white font-semibold shadow-sm" : "text-gray-500"
                }`}
              >
                Shop
              </button>
            </div>

            {/* coins */}
            <div className="flex items-center gap-2 border border-[#D5DFCB] bg-[#EEF3E8] rounded-full pl-1 pr-4 py-1 text-xs">
              <span className="w-6 h-6 rounded-full bg-[#F2B94B] flex items-center justify-center">🪙</span>
              <span className="font-semibold">Coins {coins}</span>
            </div>
          </div>

          {tab === "collection" && (
            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-3 auto-rows-max gap-4 pr-1">
              {companions.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => handleSelect(c.id)}
                    aria-pressed={active}
                    className={`w-full rounded-2xl p-3 flex flex-col text-left transition-all ${
                      active
                        ? "bg-[#E6EEDD] border-2 border-[#3F6F4F]"
                        : "bg-white border border-[#E3EADB] hover:border-[#B9CBAA]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] tracking-wider text-gray-500">PLANT COLLECTION</span>
                      {active ? (
                        <span className="w-5 h-5 rounded-full bg-[#3F6F4F] flex items-center justify-center">
                          <svg viewBox="0 0 24 24" className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3">
                            <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full border border-[#D5DFCB]" />
                      )}
                    </div>

                    {/* image companion */}
                    <div className="relative w-full h-32 my-1">
                      <Image
                        src={c.image}
                        alt={c.name}
                        fill
                        sizes="(max-width: 768px) 33vw, 300px"
                        className="object-contain"
                      />
                    </div>

                    <span className="font-semibold">{c.name}</span>
                    <span className="text-[11px] text-gray-500 leading-snug">{c.desc}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === "shop" && (
            <div className="flex-1 min-h-0 rounded-2xl border border-[#E3EADB] bg-white flex items-center justify-center text-gray-500">
              DITUNGGU YA
            </div>
          )}

          <p className="text-xs text-gray-500 mt-4">
            ⓘ Your choice will automatically be shown on the timer page.
          </p>
        </section>
        
        {/* right section (preview of companion) */}
        {tab === "collection" && (
          <aside className="min-h-0 rounded-3xl bg-[#E6EEDD] p-6 flex flex-col items-center text-center">
              <p className="w-full text-left text-sm font-semibold">Preview</p>
              <p className="text-[10px] tracking-widest text-[#3F6F4F] font-semibold mt-3">
                YOUR FOCUS COMPANION
              </p>

              <div className="relative flex-1 min-h-0 w-full my-2">
                <Image
                  src={selected.image}
                  alt={selected.name}
                  fill
                  sizes="320px"
                  className="object-contain"
                  priority
                />
              </div>

              <p className="text-6xl font-light tracking-tight">25:00</p>
              <p className="text-xs text-gray-500 mt-1">Focus · 25 mins</p>

              <p className="font-semibold mt-4">{selected.name}</p>
              <p className="text-xs text-gray-500">✓ Chosen</p>

              <Link
                href="/"
                className="w-full mt-4 py-3 rounded-full bg-[#3F6F4F] text-white text-sm font-medium hover:bg-[#356043] transition-colors"
              >
                → Go to Timer
              </Link>
          </aside>
        )}
      </main>

      {/* footer */}
      <footer className="shrink-0 px-8 md:px-20 py-3 flex items-center justify-between text-xs text-gray-500 border-t border-[#E3EADB]">
        <span>🌱 Slow down, consistency is key.</span>
        <span>© 2026. Rootine. All rights reserved.</span>
      </footer>
    </div>
  );
}