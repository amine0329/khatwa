import { useCallback, useEffect, useRef, useState } from 'react';

export type FocusStatus = 'running' | 'paused' | 'done';

export interface FocusSession {
  taskId: string;
  title: string;
  totalSec: number;
  status: FocusStatus;
  endsAt: number | null;
  remainingSec: number;
}

const STORAGE_KEY = 'khatwa-focus-session';
const DEFAULT_MINUTES = 25;

function loadSession(): FocusSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as FocusSession;
    if (!s || typeof s.taskId !== 'string' || typeof s.totalSec !== 'number') return null;
    return s;
  } catch {
    return null;
  }
}

function saveSession(session: FocusSession | null) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable: timer still works for this tab
  }
}

function secondsLeft(session: FocusSession, now: number): number {
  if (session.status === 'running' && session.endsAt) {
    return Math.max(0, Math.ceil((session.endsAt - now) / 1000));
  }
  return session.remainingSec;
}

export function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Works fully offline: pure Date.now() math + a local WebAudio chime. */
export function useFocusTimer(onFinished?: (session: FocusSession) => void) {
  const [session, setSession] = useState<FocusSession | null>(loadSession);
  const [now, setNow] = useState(() => Date.now());
  const audioRef = useRef<AudioContext | null>(null);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const remainingSec = session ? secondsLeft(session, now) : 0;

  const chime = useCallback(() => {
    try {
      const ctx = audioRef.current;
      if (ctx) {
        [0, 0.25, 0.5].forEach((delay, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = i === 2 ? 1046 : 784;
          gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.22);
          osc.connect(gain).connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.25);
        });
      }
      navigator.vibrate?.([200, 100, 200]);
    } catch {
      // sound is best-effort
    }
  }, []);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const isRunning = session?.status === 'running';
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      setSession((prev) => {
        if (!prev || prev.status !== 'running' || !prev.endsAt || t < prev.endsAt) return prev;
        const finished: FocusSession = { ...prev, status: 'done', endsAt: null, remainingSec: 0 };
        queueMicrotask(() => {
          chime();
          finishedRef.current?.(finished);
        });
        return finished;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [isRunning, chime]);

  useEffect(() => {
    if (!session) return;
    const original = document.title;
    if (session.status === 'running') document.title = `${formatClock(remainingSec)} · Focus`;
    else if (session.status === 'done') document.title = 'Focus done · Khatwa';
    return () => {
      document.title = original;
    };
  }, [session, remainingSec]);

  const start = useCallback((taskId: string, title: string, minutes?: number) => {
    try {
      if (!audioRef.current) audioRef.current = new AudioContext();
      void audioRef.current.resume();
    } catch {
      // ignore
    }
    const totalSec = Math.max(1, Math.round((minutes && minutes > 0 ? minutes : DEFAULT_MINUTES) * 60));
    const t = Date.now();
    setNow(t);
    setSession({
      taskId,
      title,
      totalSec,
      status: 'running',
      endsAt: t + totalSec * 1000,
      remainingSec: totalSec,
    });
  }, []);

  const pause = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.status !== 'running') return prev;
      return {
        ...prev,
        status: 'paused',
        endsAt: null,
        remainingSec: secondsLeft(prev, Date.now()),
      };
    });
  }, []);

  const resume = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.status !== 'paused') return prev;
      const t = Date.now();
      return { ...prev, status: 'running', endsAt: t + prev.remainingSec * 1000 };
    });
    setNow(Date.now());
  }, []);

  const addFiveMinutes = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const extra = 5 * 60;
      if (prev.status === 'running' && prev.endsAt) {
        return { ...prev, totalSec: prev.totalSec + extra, endsAt: prev.endsAt + extra * 1000 };
      }
      return {
        ...prev,
        status: prev.status === 'done' ? 'paused' : prev.status,
        totalSec: prev.totalSec + extra,
        remainingSec: prev.remainingSec + extra,
      };
    });
  }, []);

  const stop = useCallback(() => setSession(null), []);

  return { session, remainingSec, start, pause, resume, addFiveMinutes, stop };
}
