"use client";
import { useState } from "react";
import type { Todo } from "@/app/components/ToDo";

const CATEGORIES = ["💻 Work", "📚 Study", "🎨 Creative"];

type Props = {
  tasks: Todo[];
  onStart: (taskId: string, category: string) => void;
  onClose: () => void;
};

export default function SessionModal({ tasks, onStart, onClose }: Props) {
  const [taskId, setTaskId] = useState("");
  const [category, setCategory] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [customText, setCustomText] = useState("");

  // task yang sudah dicentang tidak ditampilkan
  const openTasks = tasks.filter((t) => !t.done);
  const chosenCategory = isCustom ? customText.trim() : category;
  const canStart = openTasks.some((t) => t.id === taskId) && chosenCategory !== "";

  const chip = "px-4 py-1.5 rounded-full border border-[#3F6F4F] text-xs font-medium";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#263B2E]/20 backdrop-blur-sm px-4">
      <div className="w-full max-w-md rounded-3xl bg-[#EEF4E8] border border-[#DDE5D5] shadow-xl p-5 text-[#263B2E]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">What are you working on?</h3>
          <button onClick={onClose} aria-label="Close" className="text-xl px-2">✕</button>
        </div>

        {/* pilih task */}
        <div className="flex flex-col gap-2 max-h-[35vh] overflow-y-auto">
          {openTasks.map((task) => (
            <button
              key={task.id}
              onClick={() => setTaskId(task.id)}
              className={`shrink-0 text-left break-words rounded-full border border-[#3F6F4F] px-5 py-3 text-sm font-medium ${
                taskId === task.id ? "bg-[#3F6F4F] text-white" : "bg-[#E0E8D8] text-[#3F6F4F]"
              }`}
            >
              {task.text}
            </button>
          ))}
          {openTasks.length === 0 && (
            <p className="text-sm text-gray-600">All tasks are done. Add a new one in your to-do list.</p>
          )}
        </div>

        {/* pilih kategori */}
        <h4 className="text-lg font-semibold mt-4 mb-2">Select a category</h4>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((name) => (
            <button
              key={name}
              onClick={() => {
                setCategory(name);
                setIsCustom(false);
              }}
              className={`${chip} ${!isCustom && category === name ? "bg-[#3F6F4F] text-white" : "bg-[#E0E8D8]"}`}
            >
              {name}
            </button>
          ))}
          <button
            onClick={() => setIsCustom(true)}
            className={`${chip} border-dashed ${isCustom ? "bg-[#3F6F4F] text-white" : ""}`}
          >
            + Custom
          </button>
        </div>

        {isCustom && (
          <input
            autoFocus
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            maxLength={30}
            placeholder="Category name..."
            className="w-full mt-3 rounded-full border border-[#3F6F4F] bg-white px-4 py-2 text-sm outline-none"
          />
        )}

        <button
          disabled={!canStart}
          onClick={() => onStart(taskId, chosenCategory)}
          className="w-full mt-5 py-2.5 rounded-full bg-[#3F6F4F] text-white text-sm font-medium hover:bg-[#335a40] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Start Session
        </button>
      </div>
    </div>
  );
}
