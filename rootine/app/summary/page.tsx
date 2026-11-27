"use client"
import { useState, useEffect } from "react";
import Link from "next/link";
import { getSummary, SummaryData, Range } from "@/lib/sessionApi";

// 5430 detik -> "1h 30m", 75 detik -> "1m 15s"
function formatDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return h + "h " + m + "m";
  if (m > 0) return m + "m " + s + "s";
  return s + "s";
}

// Label sumbu grafik dari bucket "YYYY-MM-DDTHH:MI"
function bucketLabel(bucket: string, range: Range) {
  if (range === "day") return bucket.slice(11, 16);   // jam
  if (range === "year") return bucket.slice(0, 7);    // bulan
  return bucket.slice(5, 10);                         // tanggal
}

const ranges: Range[] = ["day", "week", "month", "year"];

export default function Summary() {

  const [range, setRange] = useState<Range>("day");
  const [date, setDate] = useState("");   // diisi di browser (lihat useEffect di bawah)
  const [data, setData] = useState<SummaryData | null>(null);
  const [error, setError] = useState("");

  // Isi tanggal hari ini sekali, di browser (bukan saat prerender)
  useEffect(() => {
    setDate(new Date().toLocaleDateString("en-CA")); // YYYY-MM-DD
  }, []);

  // Ambil data tiap kali range atau tanggal berubah
  useEffect(() => {
    if (date === "") return;   // tunggu sampai tanggal terisi

    let cancelled = false;
    getSummary(range, date)
      .then((d) => {
        if (!cancelled) {
          setData(d);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [range, date]);

  const maxSeconds = data ? Math.max(1, ...data.rhythm.map((r) => r.seconds)) : 1;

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
          <Link href="/summary" className="px-5 py-2 rounded-full bg-[#E6EEDD] text-[#3F6F4F] font-semibold">Summary</Link>
          <Link href="/store" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Store</Link>        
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
        <main className="flex-1 min-h-0 overflow-y-auto px-8 md:px-20 pb-6">

          {/* Filter: range + tanggal */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              {ranges.map((r) => (
                <button key={r} onClick={() => setRange(r)} className="border px-3 py-1 text-sm">
                  {r.toUpperCase()} {range === r ? "*" : ""}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border px-3 py-1 text-sm"
            />
          </div>

          {error !== "" && <p className="text-red-600 text-sm mb-4">{error}</p>}
          {data === null && error === "" && <p>Loading...</p>}

          {data !== null && (
            <>
              {/* Kartu angka */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="border p-4">
                  <p className="text-xs">Total time</p>
                  <p className="text-3xl">{formatDuration(data.total_sec)}</p>
                  <p className="text-xs">{data.sessions_finished} sessions finished</p>
                </div>
                <div className="border p-4">
                  <p className="text-xs">Range</p>
                  <p className="text-lg">{data.range_start.slice(0, 10)} to {data.range_end.slice(0, 10)}</p>
                </div>
              </div>

            {/* batang graph */}
              <div className="border p-4 mb-6">
                <p className="font-bold mb-2">Study Rhythm</p>
                {data.rhythm.length === 0 && <p className="text-sm text-gray-500">No data.</p>}
                {data.rhythm.map((r) => (
                  <div key={r.bucket} className="flex items-center gap-2 text-xs mb-1">
                    <span className="w-14">{bucketLabel(r.bucket, range)}</span>
                    <div className="bg-[#3F6F4F] h-3" style={{ width: (r.seconds / maxSeconds) * 100 + "%" }}></div>
                    <span>{formatDuration(r.seconds)}</span>
                  </div>
                ))}
              </div>

              {/* Focus Recap (tabel) */}
              <div className="border p-4">
                <p className="font-bold mb-2">Focus Recap</p>
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr>
                      <th>Activity</th>
                      <th>Duration</th>
                      <th>Started</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recap.map((s) => (
                      <tr key={s.session_id}>
                        <td>{s.title}</td>
                        <td>{formatDuration(s.seconds)}</td>
                        <td>{new Date(s.started_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.recap.length === 0 && <p className="text-sm text-gray-500">No sessions.</p>}
              </div>
            </>
          )}

        </main>

    </div>
  );
}