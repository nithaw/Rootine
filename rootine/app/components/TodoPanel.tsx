"use client";
import { useState } from "react";
import { saveTasks, type Task } from "@/lib/todoApi";

export default function TodoPanel({
  tasks,
  onChange,
  onClose,
}: {
  tasks: Task[];
  onChange: (tasks: Task[]) => void;
  onClose: () => void;
}) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  // update tampilan dulu, lalu simpan ke database; kalau gagal, balikin
  async function update(next: Task[]) {
    const before = tasks;
    onChange(next);
    setError("");
    try {
      await saveTasks(next);
    } catch (e: any) {
      onChange(before);
      setError(e.message);
    }
  }

  function handleAdd() {
    const title = input.trim();
    if (!title) return;
    update([...tasks, { title, done: false }]);
    setInput("");
  }

  function handleToggle(index: number) {
    update(tasks.map((t, i) => (i === index ? { ...t, done: !t.done } : t)));
  }

  return (
    <div className="fixed top-24 right-6 z-40 w-80 rounded-3xl bg-[#EEF4E8] border p-4">
      <div className="flex justify-between mb-3">
        <h3 className="font-semibold">To Do Task</h3>
        <button onClick={onClose}>X</button>
      </div>

      <input
        className="w-full border p-2 mb-3"
        placeholder="+ Add new task..."
        value={input}
        maxLength={200}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
      />

      <ul className="text-sm">
        {tasks.map((t, i) => (
          <li key={i} className="flex items-center gap-2 py-1">
            <input type="checkbox" checked={t.done} onChange={() => handleToggle(i)} />
            <span className={t.done ? "line-through text-gray-400" : ""}>{t.title}</span>
          </li>
        ))}
      </ul>

      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}