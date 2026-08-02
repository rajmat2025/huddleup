import { create } from 'zustand';

interface ActiveCircleState {
  activeCircleId: string | null;
  setActiveCircleId: (circleId: string | null) => void;
}

/** Transient UI state for which Family Circle is currently selected. */
export const useActiveCircleStore = create<ActiveCircleState>((set) => ({
  activeCircleId: null,
  setActiveCircleId: (circleId) => {
    set({ activeCircleId: circleId });
  },
}));
