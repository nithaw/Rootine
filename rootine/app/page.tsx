"use client"
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import AuthButton from "@/app/components/AuthButton";
import TodoModal from "@/app/components/TodoModal";
import TodoPanel from "@/app/components/TodoPanel";
import { getTodayTodo, type Task } from "@/lib/todoApi";
import { startSession, finishSession } from "@/lib/sessionApi";
import {supabase} from "@/lib/supabase";

const DEFAULT_MINUTES = 25;
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;


export default function Home() {
  
  // durasi sesi (menit), bisa diubah user
  const [duration, setDuration] = useState(DEFAULT_MINUTES);
  const [draft, setDraft] = useState(String(DEFAULT_MINUTES)); // isi kotak input
  const totalTime = duration * 60;
  const [isEditing, setIsEditing] = useState(false); // tombol pensil
  const [isChoosing, setIsChoosing] = useState(false); // popup pilih task
  const [inSession, setInSession] = useState(false); // true sejak Start Session sampai Stop

  const [timeLeft, setTimeLeft] = useState(totalTime);
  const [isRunning, setIsRunning] = useState(false);

  const [showCamera, setShowCamera] = useState(false);  
  const videoRef = useRef<HTMLVideoElement>(null);    

  // ID sesi yang lagi berjalan di database (null kalau tidak ada)
  const sessionId = useRef<string | null>(null);

  //todo
  const [tasks, setTasks] = useState<Task[] | null>(null); // null = hari ini belum bikin list
  const hasTodo = tasks !== null;                          // sudah bikin list hari ini?
  const [showPanel, setShowPanel] = useState(false);       // panel To Do Task (kanan)
  const [showTodo, setShowTodo] = useState(false); // modal kelihatan?

  // kamera disembunyikan selama modal to-do terbuka
  const cameraVisible = showCamera && !(showTodo && !hasTodo);

  // cek ke database pas halaman dibuka / pas login
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) return;
      getTodayTodo()
        .then((t) => { if (t) setTasks(t); else setShowTodo(true); })
        .catch((e) => console.log(e.message));
    });
    return () => data.subscription.unsubscribe();
  }, []);


  //use effect timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => { 
        setTimeLeft((prevTime) => prevTime - 1);
      }, 1000); 
    }
    return () => clearInterval(timer); 
  }, [isRunning, timeLeft]);
  
  //use effect camera
  useEffect(() => {
    if (!cameraVisible) return;

    let stream: MediaStream | null = null;
    let closed = false;

    navigator.mediaDevices.getUserMedia({ video: true }).then((s) => {
      //box sudah ditutup sebelum kamera siap: langsung matikan
      if (closed) {
        s.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;  // assign kamera ke video
      }
    }).catch((e) => console.log(e.message));

    //di run pas box ditutup
    return () => {
      closed = true;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraVisible]);

//timer habis
  useEffect(() => {
    if (timeLeft === 0 && sessionId.current !== null) {
      const id = sessionId.current;
      sessionId.current = null;
      finishSession(id).catch((e) => console.log(e.message));
    }
  }, [timeLeft]);
  
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
    
  let displaySeconds;
  if (seconds < 10) {
    displaySeconds = "0" + seconds; 
  } else {
    displaySeconds = seconds;       
  }

  let displayMinutes;
  if (minutes < 10) {
    displayMinutes = "0" + minutes; 
  } else { 
    displayMinutes = minutes;       
  }

  const displayTime = `${displayMinutes}:${displaySeconds}`;
  
  // true hanya kalau timer benar-benar lagi hitung mundur
  const isCounting = isRunning && timeLeft > 0;

  // durasi cuma bisa diubah kalau tidak ada sesi yang jalan / pause
  const canEditDuration = timeLeft === 0 || !inSession;

  function applyDuration(minutes: number) {
    setDuration(minutes);
    setTimeLeft(minutes * 60);
    setIsRunning(false);
    setInSession(false);
  }

  function handleDurationInput(value: string) {
    setDraft(value);
    const n = Number(value);
    if (Number.isInteger(n) && n >= MIN_MINUTES && n <= MAX_MINUTES) applyDuration(n);
  }

  function stepDuration(change: number) {
    const n = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, duration + change));
    setDraft(String(n));
    applyDuration(n);
  }

  //start and pause buttont text
  const startPauseText = isCounting ? "Pause" : "Start";

//ngehandle button handleStartPauseClick
  function handleStartPauseClick() {
    if (isRunning === true) {
      setIsRunning(false); 
    } else {
      if (!hasTodo) { setShowTodo(true); return; }
      //mulai dari waktu penuh = sesi baru di database
      if (timeLeft === totalTime) {
        startSession(totalTime)
          .then((id) => { sessionId.current = id; })
          .catch((e) => console.log(e.message));
      }
      setInSession(true);
      setIsRunning(true); 
    }
  }

  //stop button handleStopClick
  function handleStopClick() {
    // TODO back-end: tandai sesi gagal
    setInSession(false);
    setIsRunning(false);    
    setTimeLeft(totalTime);  
  }

//progress bar
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  // sesi lagi jalan / pause / selesai
  const hasSession = isRunning || timeLeft !== totalTime;
  // tanpa to-do list hari ini, tombol Start tidak muncul
  //const showControls = tasks.length > 0 || hasSession;
  const showControls = (tasks?.length ?? 0) > 0 || hasSession;


  // muncul otomatis saat pertama kali masuk di hari itu
  //const autoAsk = loaded && !asked && !isCounting && (timeLeft === totalTime || timeLeft === 0);
  //const showTodo = todoOpen || autoAsk;

  // function closeTodo() {
  //   markAsked();
  //   setTodoOpen(false);
  // }

  //status text
  let statusText;
  if (timeLeft === 0) {
    statusText = "Session complete";
  } else if (isRunning) {
    statusText = "Ongoing session";
  } else if (showControls) {
    statusText = "Ready to focus";
  } else {
    statusText = "Set up session";
  }

  //Message for encouragement text MWHEHEHE
  let encouragement;
  if (timeLeft === 0) {
    encouragement = "Nice work, your focus grew.";
  } else if (isRunning) {
    encouragement = "Keep up your focus.";
  } else if (showControls) {
    encouragement = "Press start when you're ready.";
  } else {
    encouragement = "Make your to-do list to begin.";
  }


  return(
    <>
      <div className="min-h-screen flex flex-col bg-[#F6F9F2] text-[#263B2E]">
    
        {/* header */}
        <header className="w-full shrink-0 px-8 md:px-20 py-4 flex items-center justify-between border-b border-[#E3EADB]">
          {/* logo */}
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">rootine</h1>
          </div>

          {/* navigation */}
          <nav className="hidden md:flex items-center gap-2 text-sm">
            <Link href="/" className="px-5 py-2 rounded-full bg-[#E6EEDD] text-[#3F6F4F] font-semibold">Timer</Link>
            <Link href="/summary" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Summary</Link>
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
          <AuthButton />
        </header>


        {/* main content */}
        <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-4">

          {/* bulatan kecil: buka & update to-do list */}
          {showControls && (
            <button
              onClick={() => setShowTodo(true)}
              aria-label="To-do"
              className="absolute top-4 right-8 md:right-20 w-12 h-12 rounded-full bg-[#3F6F4F] text-white hover:bg-[#335a40] flex items-center justify-center"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 6h9M11 12h9M11 18h9M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" />
              </svg>
            </button>
          )}

          <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6F4F] flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3F6F4F]" />
            {statusText}
          </p>

          <h2 className="text-2xl md:text-3xl text-center font-medium mt-2 mb-3">Give your focus room to grow</h2>

          {/* vh = % of screen height, so everything shrinks on short screens instead of scrolling */}
          {/* yang vh jangan di ubah, nanti kalo diubah bakal scrollable di screen lain, jadi ga responsive */}
          <img src ="/companion/Caro.png" alt="Mascot" className="h-[22vh] w-auto object-contain mb-2" />

          {showControls && (
            <button
              onClick={() => setShowCamera(true)}
              className="mb-2 px-6 py-2 rounded-full bg-[#263B2E] text-white text-sm font-medium hover:bg-[#3F6F4F] transition-colors flex items-center gap-2"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              Preview
            </button>
          )}

          <div className="relative">
            <p className="text-[14vh] text-center font-medium tracking-tighter leading-none">{displayTime}</p>

            {showControls && (
              <button
                onClick={() => setIsEditing(!isEditing)}
                disabled={!canEditDuration}
                aria-label="Edit"
                className="absolute left-full top-1/2 -translate-y-1/2 ml-3 w-9 h-9 rounded-full border border-[#3F6F4F] flex items-center justify-center hover:bg-[#E6EEDD] disabled:opacity-40"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <path d="M4 20l1-5L16 4l4 4L9 19z" />
                </svg>
              </button>
            )}
          </div>
          
          <p className="text-sm text-center text-gray-500 mt-2 mb-3">minutes left</p>

          {/* atur durasi, muncul kalau tombol pensil ditekan */}
          {isEditing && showControls && canEditDuration && (
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
              <button
                onClick={() => stepDuration(-5)}
                disabled={!canEditDuration}
                className="w-7 h-7 rounded-full border border-[#DDE5D5] hover:bg-[#E6EEDD] disabled:opacity-40"
              >
                −
              </button>
              <input
                type="number"
                min={MIN_MINUTES}
                max={MAX_MINUTES}
                value={draft}
                disabled={!canEditDuration}
                onChange={(e) => handleDurationInput(e.target.value)}
                onBlur={() => setDraft(String(duration))}
                aria-label="Durasi"
                className="w-16 rounded-full border border-[#DDE5D5] bg-white py-1 text-center disabled:bg-transparent disabled:opacity-60"
              />
              <button
                onClick={() => stepDuration(5)}
                disabled={!canEditDuration}
                className="w-7 h-7 rounded-full border border-[#DDE5D5] hover:bg-[#E6EEDD] disabled:opacity-40"
              >
                +
              </button>
              <span>min</span>
            </div>
          )}
          
          
          <div>
            {showControls ? (
              <div className="flex justify-center gap-4">

                <button 
                  className="px-10 py-3 w-36 bg-[#3F6F4F] text-white text-sm font-medium rounded-full hover:bg-[#335a40] transition-colors flex items-center justify-center gap-2" 
                  onClick={handleStartPauseClick}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d={isCounting ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M7 4l13 8-13 8z"} />
                  </svg>
                  {startPauseText}
                </button>
                <button 
                  className="px-10 py-3 w-36 bg-[#F6F9F2] text-[#263B2E] text-sm font-medium rounded-full border border-[#DDE5D5] hover:bg-[#E6EEDD] transition-colors flex items-center justify-center gap-2" 
                  onClick={handleStopClick}
                >
                  Stop
                </button>

              </div>
            ) : (
              <button
                onClick={() => setShowTodo(true)}
                className="mx-auto px-12 py-3 bg-[#3F6F4F] text-white text-sm font-medium rounded-full hover:bg-[#335a40] transition-colors flex items-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <path d="M4 20l1-5L16 4l4 4L9 19z" />
                </svg>
                Make To-Do List
              </button>
            )}
          </div>

          {/* Progress bar nih wakk*/}
          <div className="w-72 h-1 mt-5 bg-[#DDE5D5] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#A9C79A] rounded-full transition-all duration-1000 ease-linear"
              style={{ width: progress + "% " }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-3">{encouragement}</p>

          {/* white noise: baru tampilan, audionya belum ada */}
          <p className="text-xs text-gray-500 mt-4 flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 010 6" />
            </svg>
            White Noise <span className="text-[#3F6F4F]">· Active</span>
          </p>

      
        </main>


        {/* ---------- FOOTER ---------- */}
        <footer className="w-full shrink-0 border-t border-[#DDE5D5] px-8 md:px-20 py-4 flex items-center justify-between text-xs text-gray-500">
          <p> Slow down, consistency is key.</p>
          <p>© 2026. Rootine. All rights reserved.</p>
        </footer>

      </div>
        {/* ---------- CAMERA ---------- */}
      {cameraVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263B2E]/20 px-4">
          <div className="w-full max-w-xl rounded-3xl bg-[#EEF4E8] border border-[#DDE5D5] shadow-xl p-4">

            {/* Kotak header */}
            <div className="flex items-center justify-between mb-4">
              <p >
                Camera preview
              </p>
              <button
                onClick={() => setShowCamera(false)}
              >
                X
              </button>
            </div>

            {/* Video area */}
            <div
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
            </div>

          </div>
        </div>
      )}

      {/* ---------- TO-DO MODAL ---------- */}
      {showTodo && !hasTodo && (
        <TodoModal
          onDone={(t) => { setTasks(t); setShowTodo(false); }}
          onClose={() => setShowTodo(false)}
        />
      )}

      {/* ---------- TO DO TASK PANEL (kanan) ---------- */}
      {tasks !== null && !showPanel && (
        <button
          className="fixed top-24 right-6 z-40 rounded-full border bg-[#3F6F4F] text-white px-4 py-2 text-sm"
          onClick={() => setShowPanel(true)}
        >
          Tasks
        </button>
      )}
      {tasks !== null && showPanel && (
        <TodoPanel
          tasks={tasks}
          onChange={setTasks}
          onClose={() => setShowPanel(false)}
        />
      )}
    </>
  );
}