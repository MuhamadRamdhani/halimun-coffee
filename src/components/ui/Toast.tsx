"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const HIDE_MS = 2800;
const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const notify = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    setShow(true);
    timer.current = setTimeout(() => setShow(false), HIDE_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Reduced motion drops the slide and keeps a short fade
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        role="status"
        data-show={show ? "true" : "false"}
        className="pointer-events-none fixed bottom-5 right-5 z-60 max-w-[min(380px,calc(100%-40px))] translate-y-3 rounded-md bg-ink px-4 py-3 font-display text-[0.9rem] text-bg opacity-0 shadow-pop transition-[opacity,transform] duration-[260ms] ease-out data-[show=true]:translate-y-0 data-[show=true]:opacity-100 motion-reduce:translate-y-0 motion-reduce:duration-200"
      >
        {message}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
