"use client"
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { startSession, finishSession, stopSession } from "@/lib/sessionApi";
import AuthButton from "@/app/components/AuthButton";
import TodoModal from "@/app/components/TodoModal";
import TodoPanel from "@/app/components/TodoPanel";
import { getTodayTodo, type Task } from "@/lib/todoApi";
import {supabase} from "@/lib/supabase";

export default function Home() {
  
  const totalTime = 100 ;  

  const [timeLeft, setTimeLeft] = useState(totalTime);
  const [isRunning, setIsRunning] = useState(false);

  const [showCamera, setShowCamera] = useState(true);  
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

    navigator.mediaDevices.getUserMedia({ video: true }).then((s) => {
      stream = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;  // assign kamera ke video
      }
    });

    //di run pas box ditutup
    return () => {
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
  
  //start and pause buttont text
  let startPauseText;
  if (isRunning === true) {
    startPauseText = "Pause";
  } else {
    startPauseText = "Start";
  }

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
      setIsRunning(true); 
    }
  }

  //stop button handleStopClick
  function handleStopClick() {
   //Stop sebelum selesai = sesi gagal (tidak dihitung total time)
    if (sessionId.current !== null) {
      const id = sessionId.current;
      sessionId.current = null;
      stopSession(id).catch((e) => console.log(e.message));
    }
    setIsRunning(false);    
    setTimeLeft(totalTime);  
  }

//progress bar
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  //status text
  let statusText;
  if (timeLeft === 0) {
    statusText = "Session complete";
  } else if (isRunning === true) {
    statusText = "Ongoing session";
  } else {
    statusText = "Ready to focus";
  }

  //Message for encouragement text MWHEHEHE
  let encouragement;
  if (timeLeft === 0) {
    encouragement = "Nice work, your focus grew.";
  } else if (isRunning === true) {
    encouragement = "Keep up your focus.";
  } else {
    encouragement = "Press start when you're ready.";
  }

  
  return(
    <>
      <div className="h-screen overflow-hidden flex flex-col bg-[#F6F9F2] text-[#263B2E]">
    
       {/* HEADER RARGHHHHHHHHH */}
        <header className="w-full shrink-0 px-8 md:px-20 py-4 flex items-center justify-between">

         {/* LOGO */}
          <div className="flex items-center gap-3"> 
            <h1 className="text-2xl font-bold tracking-tight">rootine</h1>
          </div>

          {/* Nav tabs */}
          <nav className="hidden md:flex items-center gap-2 text-sm">
            <Link href="/" className="px-5 py-2 rounded-full bg-[#E6EEDD] text-[#3F6F4F] font-semibold">Timer</Link>
            <Link href="/summary" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Summary</Link>
            <Link href="/store" className="px-5 py-2 rounded-full text-gray-500 hover:bg-[#E6EEDD] transition-colors">Store</Link>
          </nav>

          {/* User */}
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="hidden sm:inline">Halo, Megan</span>
            {/* <div className="w-9 h-9 rounded-full bg-[#E6EEDD] text-[#3F6F4F] text-xs font-bold flex items-center justify-center">
              M
            </div> */}
          </div>
          <AuthButton />
        </header>


        {/* main content */}
        <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-4">

          <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6F4F] flex items-center gap-2">
            {statusText}
          </p>

          <h2 className="text-2xl md:text-3xl text-center font-medium mt-2 mb-3">Give your focus room to grow</h2>

          {/* vh = % of screen height, so everything shrinks on short screens instead of scrolling */}
          {/* yang vh jangan di ubah, nanti kalo diubah bakal scrollable di screen lain, jadi ga responsive */}
          <img src ="/placeHolder.jpe" alt="Mascot" className="h-[22vh] w-auto object-contain mb-2" />

          <p className="text-sm text-gray-500 mb-1"> <span>Focus</span> - 25 min</p>

          <p className="text-[14vh] text-center font-medium tracking-tighter leading-none">{displayTime}</p>
          
          <p className="text-sm text-center text-gray-500 mt-2 mb-4">minutes left</p>
          
          
          <div className="flex justify-center gap-4">

            <button 
              className="px-10 py-3 w-36 bg-[#3F6F4F] text-white text-sm font-medium rounded-full hover:bg-[#335a40] transition-colors flex items-center justify-center gap-2" 
              onClick={handleStartPauseClick}
            >
              {startPauseText}
            </button>
            <button 
              className="px-10 py-3 w-36 bg-[#F6F9F2] text-[#263B2E] text-sm font-medium rounded-full border border-[#DDE5D5] hover:bg-[#E6EEDD] transition-colors flex items-center justify-center gap-2" 
              onClick={handleStopClick}
            >
              Stop
            </button>
            
          </div>

          {/* Progress bar nih wakk*/}
          <div className="w-72 h-1 mt-5 bg-[#DDE5D5] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#A9C79A] rounded-full transition-all duration-1000 ease-linear"
              style={{ width: progress + "% " }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-3">{encouragement}</p>

      
        </main>


        {/* ---------- FOOTER ---------- */}
        {/* <footer className="w-full shrink-0 px-8 md:px-20 py-4 flex items-center justify-between text-xs text-gray-500">
          <p> Slow down, consistency is key.</p>
          <p>© 2026. Rootine. All rights reserved.</p>
        </footer> */}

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