import { supabase } from "@/lib/supabase";

export type Task = { title: string; done: boolean };

// tanggal hari ini (WIB), format YYYY-MM-DD
function todayWIB() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// null = hari ini belum bikin list
export async function getTodayTodo(): Promise<Task[] | null> {
  const { data, error } = await supabase
    .from("daily_todos")
    .select("tasks")
    .eq("todo_date", todayWIB())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? (data.tasks as Task[]) : null;
}

// bikin list hari ini (cuma bisa sekali per hari per akun)
export async function createTodo(titles: string[]): Promise<Task[]> {
  const tasks: Task[] = titles.map((title) => ({ title, done: false }));
  const { error } = await supabase.from("daily_todos").insert({ tasks });
  if (error) {
    if (error.code === "23505") throw new Error("You already made today's list.");
    throw new Error(error.message);
  }
  return tasks;
}

// simpan perubahan (centang / tambah task) ke list hari ini
export async function saveTasks(tasks: Task[]) {
  const { error } = await supabase
    .from("daily_todos")
    .update({ tasks })
    .eq("todo_date", todayWIB());
  if (error) throw new Error(error.message);
}