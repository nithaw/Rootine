"use client";
import { useState } from "react";
import { createTodo, type Task } from "@/lib/todoApi";

export default function TodoModal({
  onDone,
  onClose,
}: {
  onDone: (tasks: Task[]) => void;
  onClose: () => void;
}) {
  const [input, setInput] = useState("");
  const [tasks, setTasks] = useState<string[]>([]);
  const [error, setError] = useState("");

  // tambah task ke daftar (di memori dulu, belum ke database)
  function handleAdd() {
    const title = input.trim();
    if (!title) return;
    setTasks([...tasks, title]);
    setInput("");
  }

  // hapus task dari daftar
  function handleRemove(index: number) {
    setTasks(tasks.filter((_, i) => i !== index));
  }

  // klik Continue: simpan semua task sekaligus ke database
  async function handleContinue() {
    if (tasks.length === 0) {
      setError("Add at least one task.");
      return;
    }
    try {
      const saved = await createTodo(tasks);
      onDone(saved);
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263B2E]/20 px-4">
      <div className="w-full max-w-md rounded-3xl bg-[#EEF4E8] p-6">
        <div className="flex justify-between mb-2">
          <h3 className="font-semibold">Make A To-Do List</h3>
          <button onClick={onClose}>X</button>
        </div>

        <p className="text-sm mb-2">
          You must add tasks you want to accomplish before starting a session.
        </p>

        <input
          className="w-full border p-2 mb-3"
          placeholder="+ Add new task..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
        />

        <ul className="mb-3 text-sm">
          {tasks.map((t, i) => (
            <li key={i} className="flex items-center gap-2 border-b py-1">
              <input type="checkbox" disabled />
              <span className="flex-1">{t}</span>
              <button onClick={() => handleRemove(i)}>🗑</button>
            </li>
          ))}
        </ul>

        {error && <p className="text-sm text-red-600 mb-2">{error}</p>}

        <button
          onClick={handleContinue}
          className="w-full rounded-full bg-[#3F6F4F] text-white py-2"
        >
          Continue
        </button>
      </div>
    </div>
  );
}