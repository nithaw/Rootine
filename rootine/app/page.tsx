"use client"  //to give page iterative elements

import { useState, useEffect } from "react";

export default function Home() {

  const[timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const[isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prevTime) => prevTime - 1);
      }, 1000); 
    }
    return () => clearInterval(timer); 
  }, [isRunning, timeLeft]);
  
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
  
  // --- 1. Start/Pause Toggle Logic ---
  let startPauseText;
  if (isRunning === true) {
    startPauseText = "Pause";
  } else {
    startPauseText = "Start";
  }

  function handleStartPauseClick() {
    if (isRunning === true) {
      setIsRunning(false); 
    } else {
      setIsRunning(true); 
    }
  }

  // --- 2. Stop Logic ---
  function handleStopClick() {
    setIsRunning(false); // Freezes the timer
    setTimeLeft(300);    // Resets it back to 5 minutes
  }
  // -----------------------------------

  const displayTime = `${displayMinutes}:${displaySeconds}`;

  return(
    <div className="min-h-screen flex flex-col bg-black text-white">
  
      <header className="w-full p-8">
        <h1 className="text-3xl font-bold tracking-wider">Rootine</h1>
      </header>


      <main className="flex-1 flex flex-col items-center justify-center pb-20">

        <img src ="/placeHolder.jpe" alt="Tree" className="w-32 h-32 mb-8" />
        <p className="text-8xl text-center font-mono font-semibold tracking-tight">{displayTime}</p>
        
        <p className="text-xl text-center text-gray-400 mt-4 mb-8">minutes left</p>
        
        
        <div className="flex justify-center gap-4">

          <button 
            className="px-10 py-3 w-40 bg-white text-black font-medium rounded-xl hover:bg-gray-200 transition-colors" 
            onClick={handleStartPauseClick}
          >
            {startPauseText}
          </button>
          <button 
            className="px-10 py-3 w-40 bg-gray-800 text-white font-medium rounded-xl hover:bg-gray-700 transition-colors border border-gray-600" 
            onClick={handleStopClick}
          >
            Stop
          </button>
          
        </div>

      </main>

      <header className="w-full p-8">
        <h1 className="text-3xl font-bold tracking-wider">Rootine</h1>
        <div className="flex justify-center gap"></div>
      </header>

    </div>
  )
}