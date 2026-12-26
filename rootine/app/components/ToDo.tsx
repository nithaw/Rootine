"use client";
import { useEffect, useState } from "react";

export type Todo = { id: string; text: string; done: boolean };

type Props = {
  tasks: Todo[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
};

export default function TodoModal({ tasks, onAdd, onToggle, onRemove, onClose }: Props) {
  const [text, setText] = useState("");
  const canContinue = tasks.length > 0 || text.trim() !== "";

  // tombol Esc = tutup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function addCurrent() {
    const value = text.trim();
    if (value === "") return;
    onAdd(value);
    setText("");
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#263B2E]/20 backdrop-blur-sm px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="todo-title"
        className="w-full max-w-md rounded-3xl bg-[#EEF4E8] border border-[#DDE5D5] shadow-xl p-5 text-[#263B2E]"
      >
        <div className="flex items-center justify-between">
          <h3 id="todo-title" className="text-lg font-semibold">Make A To-Do List</h3>
          <button onClick={onClose} aria-label="Close" className="text-xl px-2">✕</button>
        </div>
        <p className="text-sm text-gray-600 mt-1 mb-4">
          You must add tasks you want to accomplish before starting a session.
        </p>

        {/* Enter = tambah task */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addCurrent();
          }}
        >
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={100}
            placeholder="+ Add new task..."
            aria-label="New task"
            className="w-full rounded-full border border-[#3F6F4F] bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A9C79A]"
          />
        </form>

        <ul className="max-h-[35vh] overflow-y-auto mt-2">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-3 py-3 border-b border-[#3F6F4F]/40">
              <label className="flex flex-1 min-w-0 items-center gap-3 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => onToggle(task.id)}
                  className="w-4 h-4 shrink-0 accent-[#3F6F4F]"
                />
                <span className={task.done ? "break-words min-w-0 line-through text-gray-400" : "break-words min-w-0"}>
                  {task.text}
                </span>
              </label>
              <button onClick={() => onRemove(task.id)} aria-label={`Delete ${task.text}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                </svg>
              </button>
            </li>
          ))}
        </ul>

        <button
          disabled={!canContinue}
          onClick={() => {
            addCurrent(); // teks yang belum di-Enter ikut tersimpan
            onClose();
          }}
          className="w-full mt-5 py-2.5 rounded-full bg-[#3F6F4F] text-white text-sm font-medium hover:bg-[#335a40] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
