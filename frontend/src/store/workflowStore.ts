import { create } from 'zustand';

interface WorkflowRunState {
  status: 'idle' | 'running' | 'success' | 'failed';
  progressValue: number;
  progressMax: number;
  executingNode: string | null;
  resultData: Record<string, unknown> | null;
  errorMessage: string | null;

  startRun: () => void;
  setProgress: (value: number, max: number) => void;
  setExecutingNode: (node: string | null) => void;
  setSuccess: (data: Record<string, unknown>) => void;
  setFailed: (message: string) => void;
  reset: () => void;
}

export const useWorkflowRunStore = create<WorkflowRunState>((set) => ({
  status: 'idle',
  progressValue: 0,
  progressMax: 100,
  executingNode: null,
  resultData: null,
  errorMessage: null,

  startRun: () => set({ status: 'running', progressValue: 0, resultData: null, errorMessage: null, executingNode: null }),
  setProgress: (value, max) => set({ progressValue: value, progressMax: max }),
  setExecutingNode: (node) => set({ executingNode: node }),
  setSuccess: (data) => set({ status: 'success', resultData: data, executingNode: null }),
  setFailed: (message) => set({ status: 'failed', errorMessage: message, executingNode: null }),
  reset: () => set({ status: 'idle', progressValue: 0, progressMax: 100, executingNode: null, resultData: null, errorMessage: null }),
}));
