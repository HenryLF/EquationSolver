import { create } from "zustand";
import { detectLang, LANG_STORAGE_KEY, type Lang } from "./lang";
import type { Step } from "solver-math/equation";

export type DrawingMode = "scale" | "panels";

interface SolverState {
  steps: Step[]; // empty until an equation is entered
  drawingMode: DrawingMode;
  lang: Lang;
  historyOpen: boolean; // the history side panel, starts open
  start: (step: Step) => void;
  push: (step: Step) => void;
  undo: () => void;
  goTo: (index: number) => void;
  reset: () => void;
  setDrawingMode: (mode: DrawingMode) => void;
  setLang: (lang: Lang) => void;
  toggleHistory: () => void;
}

export const useSolver = create<SolverState>()((set) => ({
  steps: [],
  drawingMode: "panels",
  lang: detectLang(),
  historyOpen: true,
  start: (step) => set({ steps: [step] }),
  push: (step) => set((s) => ({ steps: [...s.steps, step] })),
  undo: () =>
    set((s) => (s.steps.length > 1 ? { steps: s.steps.slice(0, -1) } : s)),
  goTo: (index) =>
    set((s) =>
      Number.isInteger(index) && index >= 0 && index < s.steps.length
        ? { steps: s.steps.slice(0, index + 1) }
        : s,
    ),
  reset: () => set({ steps: [] }),
  setDrawingMode: (drawingMode) => set({ drawingMode }),
  toggleHistory: () => set((s) => ({ historyOpen: !s.historyOpen })),
  setLang: (lang) => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Storage can be unavailable (private browsing). The choice still
      // applies for this visit.
    }
    set({ lang });
  },
}));
