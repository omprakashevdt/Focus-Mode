import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from "react";
import { storage } from "@/src/utils/storage";

// ---------- Types ----------
export type Priority = "low" | "medium" | "high";
export type TaskStatus = "pending" | "in_progress" | "completed";

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  estimatedMinutes?: number;
  actualSeconds: number;
  status: TaskStatus;
  dueDate?: string; // ISO
  completedAt?: string; // ISO
  createdAt: string;
  category?: string;
  timerStartedAt?: number; // ms timestamp when timer started
}

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  category?: string;
  priority?: Priority;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AlarmRepeat = "none" | "daily" | "weekdays" | "weekends";

export interface Alarm {
  id: string;
  title: string;
  hour: number; // 0-23
  minute: number; // 0-59
  repeat: AlarmRepeat;
  enabled: boolean;
  sound: string; // label
}

export interface PomodoroSession {
  id: string;
  taskId?: string;
  focusSeconds: number; // actual focus seconds completed
  breakSeconds: number;
  completed: boolean;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface FocusSession {
  id: string;
  startTime: string;
  endTime?: string;
  durationSeconds: number;
  completed: boolean;
  createdAt: string;
}

export interface StopwatchSession {
  id: string;
  totalSeconds: number;
  laps: number[]; // each lap time in seconds
  createdAt: string;
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  rounds: number;
}

export interface Settings {
  pomodoro: PomodoroSettings;
  notificationsEnabled: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
}

interface AppState {
  tasks: Task[];
  todos: Todo[];
  notes: Note[];
  alarms: Alarm[];
  pomodoroSessions: PomodoroSession[];
  focusSessions: FocusSession[];
  stopwatchSessions: StopwatchSession[];
  settings: Settings;
}

const DEFAULT_STATE: AppState = {
  tasks: [],
  todos: [],
  notes: [],
  alarms: [],
  pomodoroSessions: [],
  focusSessions: [],
  stopwatchSessions: [],
  settings: {
    pomodoro: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, rounds: 4 },
    notificationsEnabled: true,
    hapticsEnabled: true,
    soundEnabled: true,
  },
};

const STORAGE_KEY = "ff_app_state_v1";

interface AppContextValue extends AppState {
  ready: boolean;
  // Tasks
  addTask: (t: Omit<Task, "id" | "createdAt" | "actualSeconds" | "status"> & { status?: TaskStatus }) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskTimer: (id: string) => void;
  completeTask: (id: string) => void;
  // Todos
  addTodo: (t: Omit<Todo, "id" | "createdAt" | "completed">) => Todo;
  toggleTodo: (id: string) => void;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  deleteTodo: (id: string) => void;
  // Notes
  addNote: (n: Omit<Note, "id" | "createdAt" | "updatedAt" | "pinned" | "tags"> & { tags?: string[]; pinned?: boolean }) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  togglePinNote: (id: string) => void;
  deleteNote: (id: string) => void;
  // Alarms
  addAlarm: (a: Omit<Alarm, "id" | "enabled"> & { enabled?: boolean }) => Alarm;
  updateAlarm: (id: string, patch: Partial<Alarm>) => void;
  toggleAlarm: (id: string) => void;
  deleteAlarm: (id: string) => void;
  // Pomodoro
  logPomodoroSession: (s: Omit<PomodoroSession, "id" | "createdAt" | "date">) => void;
  // Focus
  logFocusSession: (s: Omit<FocusSession, "id" | "createdAt">) => void;
  // Stopwatch
  logStopwatchSession: (s: Omit<StopwatchSession, "id" | "createdAt">) => void;
  // Settings
  updateSettings: (patch: Partial<Settings>) => void;
  updatePomodoroSettings: (patch: Partial<PomodoroSettings>) => void;
  // Bulk
  clearAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
const nowIso = () => new Date().toISOString();
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const persistRef = useRef<NodeJS.Timeout | null>(null);

  // Load
  useEffect(() => {
    (async () => {
      const raw = await storage.getItem<string>(STORAGE_KEY, "");
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as AppState;
          setState({ ...DEFAULT_STATE, ...parsed, settings: { ...DEFAULT_STATE.settings, ...parsed.settings, pomodoro: { ...DEFAULT_STATE.settings.pomodoro, ...parsed.settings?.pomodoro } } });
        } catch {}
      }
      setReady(true);
    })();
  }, []);

  // Persist (debounced)
  useEffect(() => {
    if (!ready) return;
    if (persistRef.current) clearTimeout(persistRef.current);
    persistRef.current = setTimeout(() => {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    }, 250);
  }, [state, ready]);

  // ---------- Tasks ----------
  const addTask: AppContextValue["addTask"] = useCallback((t) => {
    const task: Task = {
      id: uid(),
      createdAt: nowIso(),
      actualSeconds: 0,
      status: t.status ?? "pending",
      title: t.title,
      description: t.description,
      priority: t.priority,
      estimatedMinutes: t.estimatedMinutes,
      dueDate: t.dueDate,
      category: t.category,
    };
    setState((s) => ({ ...s, tasks: [task, ...s.tasks] }));
    return task;
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  }, []);

  const toggleTaskTimer = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        if (t.timerStartedAt) {
          const elapsed = Math.floor((Date.now() - t.timerStartedAt) / 1000);
          return { ...t, actualSeconds: t.actualSeconds + elapsed, timerStartedAt: undefined, status: t.status === "pending" ? "in_progress" : t.status };
        }
        return { ...t, timerStartedAt: Date.now(), status: "in_progress" };
      }),
    }));
  }, []);

  const completeTask = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        if (t.status === "completed") {
          return { ...t, status: "pending", completedAt: undefined };
        }
        const extra = t.timerStartedAt ? Math.floor((Date.now() - t.timerStartedAt) / 1000) : 0;
        return { ...t, status: "completed", completedAt: nowIso(), actualSeconds: t.actualSeconds + extra, timerStartedAt: undefined };
      }),
    }));
  }, []);

  // ---------- Todos ----------
  const addTodo: AppContextValue["addTodo"] = useCallback((t) => {
    const todo: Todo = { id: uid(), completed: false, createdAt: nowIso(), title: t.title, category: t.category, priority: t.priority };
    setState((s) => ({ ...s, todos: [todo, ...s.todos] }));
    return todo;
  }, []);
  const toggleTodo = useCallback((id: string) => {
    setState((s) => ({ ...s, todos: s.todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)) }));
  }, []);
  const updateTodo = useCallback((id: string, patch: Partial<Todo>) => {
    setState((s) => ({ ...s, todos: s.todos.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  }, []);
  const deleteTodo = useCallback((id: string) => {
    setState((s) => ({ ...s, todos: s.todos.filter((t) => t.id !== id) }));
  }, []);

  // ---------- Notes ----------
  const addNote: AppContextValue["addNote"] = useCallback((n) => {
    const note: Note = {
      id: uid(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
      title: n.title,
      content: n.content,
      tags: n.tags ?? [],
      pinned: n.pinned ?? false,
    };
    setState((s) => ({ ...s, notes: [note, ...s.notes] }));
    return note;
  }, []);
  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    setState((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: nowIso() } : n)) }));
  }, []);
  const togglePinNote = useCallback((id: string) => {
    setState((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned, updatedAt: nowIso() } : n)) }));
  }, []);
  const deleteNote = useCallback((id: string) => {
    setState((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));
  }, []);

  // ---------- Alarms ----------
  const addAlarm: AppContextValue["addAlarm"] = useCallback((a) => {
    const alarm: Alarm = { id: uid(), enabled: a.enabled ?? true, title: a.title, hour: a.hour, minute: a.minute, repeat: a.repeat, sound: a.sound };
    setState((s) => ({ ...s, alarms: [...s.alarms, alarm].sort((x, y) => x.hour * 60 + x.minute - (y.hour * 60 + y.minute)) }));
    return alarm;
  }, []);
  const updateAlarm = useCallback((id: string, patch: Partial<Alarm>) => {
    setState((s) => ({ ...s, alarms: s.alarms.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  }, []);
  const toggleAlarm = useCallback((id: string) => {
    setState((s) => ({ ...s, alarms: s.alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)) }));
  }, []);
  const deleteAlarm = useCallback((id: string) => {
    setState((s) => ({ ...s, alarms: s.alarms.filter((a) => a.id !== id) }));
  }, []);

  // ---------- Pomodoro ----------
  const logPomodoroSession = useCallback((s: Omit<PomodoroSession, "id" | "createdAt" | "date">) => {
    const session: PomodoroSession = { id: uid(), createdAt: nowIso(), date: todayKey(), ...s };
    setState((st) => ({ ...st, pomodoroSessions: [session, ...st.pomodoroSessions] }));
  }, []);

  // ---------- Focus ----------
  const logFocusSession = useCallback((s: Omit<FocusSession, "id" | "createdAt">) => {
    const session: FocusSession = { id: uid(), createdAt: nowIso(), ...s };
    setState((st) => ({ ...st, focusSessions: [session, ...st.focusSessions] }));
  }, []);

  // ---------- Stopwatch ----------
  const logStopwatchSession = useCallback((s: Omit<StopwatchSession, "id" | "createdAt">) => {
    const session: StopwatchSession = { id: uid(), createdAt: nowIso(), ...s };
    setState((st) => ({ ...st, stopwatchSessions: [session, ...st.stopwatchSessions] }));
  }, []);

  // ---------- Settings ----------
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);
  const updatePomodoroSettings = useCallback((patch: Partial<PomodoroSettings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, pomodoro: { ...s.settings.pomodoro, ...patch } } }));
  }, []);

  const clearAllData = useCallback(() => {
    setState({ ...DEFAULT_STATE });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      ready,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskTimer,
      completeTask,
      addTodo,
      toggleTodo,
      updateTodo,
      deleteTodo,
      addNote,
      updateNote,
      togglePinNote,
      deleteNote,
      addAlarm,
      updateAlarm,
      toggleAlarm,
      deleteAlarm,
      logPomodoroSession,
      logFocusSession,
      logStopwatchSession,
      updateSettings,
      updatePomodoroSettings,
      clearAllData,
    }),
    [state, ready, addTask, updateTask, deleteTask, toggleTaskTimer, completeTask, addTodo, toggleTodo, updateTodo, deleteTodo, addNote, updateNote, togglePinNote, deleteNote, addAlarm, updateAlarm, toggleAlarm, deleteAlarm, logPomodoroSession, logFocusSession, logStopwatchSession, updateSettings, updatePomodoroSettings, clearAllData]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
