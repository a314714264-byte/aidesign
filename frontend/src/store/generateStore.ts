import { create } from 'zustand';
import type { GenerationTask } from '@/types';
import * as generateApi from '@/api/generate';
import { useAuthStore } from '@/store/authStore';

interface PollingEntry {
  taskId: string;
  timer: ReturnType<typeof setTimeout> | null;
  pollCount: number;
  errorCount: number;
}

interface GenerateState {
  tasks: GenerationTask[];
  loading: boolean;
  pollingMap: Record<string, PollingEntry>;

  loadHistory: (type?: 'image' | 'video') => Promise<void>;
  submitImage: (data: Record<string, unknown>) => Promise<GenerationTask>;
  submitVideo: (data: Record<string, unknown>) => Promise<GenerationTask>;
  startPolling: (taskId: string) => void;
  stopPolling: (taskId: string) => void;
  stopAllPolling: () => void;
  updateTaskInList: (task: GenerationTask) => void;
  removeTaskFromList: (taskId: string) => void;
}

const MAX_POLL_COUNT = 600;
const MAX_POLL_ERRORS = 10;
const POLL_INTERVAL = 3000;
const MAX_PROCESSING = 5;

export const useGenerateStore = create<GenerateState>((set, get) => ({
  tasks: [],
  loading: false,
  pollingMap: {},

  loadHistory: async (type?: 'image' | 'video') => {
    set({ loading: true });
    try {
      const result = await generateApi.getHistory({ page: 1, page_size: 100, type });
      const items = result.items || [];
      set({ tasks: items, loading: false });
      items.forEach((t) => {
        if (t.status === 'processing' || t.status === 'pending' || t.status === 'queued') {
          if (!get().pollingMap[t.id]) {
            get().startPolling(t.id);
          }
        }
      });
    } catch {
      set({ loading: false });
    }
  },

  submitImage: async (data) => {
    const processingCount = get().tasks.filter(
      (t) => t.status === 'processing' || t.status === 'pending' || t.status === 'queued'
    ).length;
    if (processingCount >= MAX_PROCESSING) {
      throw new Error('生成中的任务已达上限（5条），请等待完成后再试');
    }

    set({ loading: true });
    try {
      const task = await generateApi.generateImage(
        data as unknown as Parameters<typeof generateApi.generateImage>[0]
      );
      set((state) => ({
        tasks: [task, ...state.tasks],
        loading: false,
      }));
      useAuthStore.getState().refreshCredits();
      get().startPolling(task.id);
      return task;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  submitVideo: async (data) => {
    const processingCount = get().tasks.filter(
      (t) => t.status === 'processing' || t.status === 'pending' || t.status === 'queued'
    ).length;
    if (processingCount >= MAX_PROCESSING) {
      throw new Error('生成中的任务已达上限（5条），请等待完成后再试');
    }

    set({ loading: true });
    try {
      const task = await generateApi.generateVideo(
        data as unknown as Parameters<typeof generateApi.generateVideo>[0]
      );
      set((state) => ({
        tasks: [task, ...state.tasks],
        loading: false,
      }));
      useAuthStore.getState().refreshCredits();
      get().startPolling(task.id);
      return task;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  startPolling: (taskId: string) => {
    const { pollingMap } = get();
    if (pollingMap[taskId]) return;

    const entry: PollingEntry = { taskId, timer: null, pollCount: 0, errorCount: 0 };

    const doPoll = async () => {
      const current = get().pollingMap[taskId];
      if (!current) return;

      if (current.pollCount >= MAX_POLL_COUNT) {
        get().stopPolling(taskId);
        const existingTask = get().tasks.find((t) => t.id === taskId);
        if (existingTask) {
          get().updateTaskInList({
            ...existingTask,
            status: 'failed',
            error_message: '生成超时',
          } as GenerationTask);
        }
        useAuthStore.getState().refreshCredits();
        return;
      }

      try {
        const task = await generateApi.getTaskStatus(taskId);
        if (task) {
          get().updateTaskInList(task);
          set((state) => ({
            pollingMap: {
              ...state.pollingMap,
              [taskId]: { ...state.pollingMap[taskId], pollCount: (state.pollingMap[taskId]?.pollCount || 0) + 1, errorCount: 0 },
            },
          }));
          if (task.status === 'completed' || task.status === 'failed') {
            get().stopPolling(taskId);
            useAuthStore.getState().refreshCredits();
            return;
          }
        } else {
          set((state) => ({
            pollingMap: {
              ...state.pollingMap,
              [taskId]: { ...state.pollingMap[taskId], errorCount: (state.pollingMap[taskId]?.errorCount || 0) + 1 },
            },
          }));
          if ((get().pollingMap[taskId]?.errorCount || 0) >= MAX_POLL_ERRORS) {
            get().stopPolling(taskId);
            return;
          }
        }
      } catch {
        set((state) => ({
          pollingMap: {
            ...state.pollingMap,
            [taskId]: { ...state.pollingMap[taskId], errorCount: (state.pollingMap[taskId]?.errorCount || 0) + 1 },
          },
        }));
        if ((get().pollingMap[taskId]?.errorCount || 0) >= MAX_POLL_ERRORS) {
          get().stopPolling(taskId);
          return;
        }
      }

      if (get().pollingMap[taskId]) {
        entry.timer = setTimeout(doPoll, POLL_INTERVAL);
        set((state) => ({
          pollingMap: { ...state.pollingMap, [taskId]: { ...state.pollingMap[taskId], timer: entry.timer } },
        }));
      }
    };

    set((state) => ({
      pollingMap: { ...state.pollingMap, [taskId]: entry },
    }));

    doPoll();
  },

  stopPolling: (taskId: string) => {
    const entry = get().pollingMap[taskId];
    if (entry?.timer) {
      clearTimeout(entry.timer);
    }
    set((state) => {
      const newMap = { ...state.pollingMap };
      delete newMap[taskId];
      return { pollingMap: newMap };
    });
  },

  stopAllPolling: () => {
    const { pollingMap } = get();
    Object.values(pollingMap).forEach((entry) => {
      if (entry.timer) clearTimeout(entry.timer);
    });
    set({ pollingMap: {} });
  },

  updateTaskInList: (task: GenerationTask) => {
    set((state) => {
      const exists = state.tasks.find((t) => t.id === task.id);
      if (exists) {
        const merged = { ...exists, ...task };
        return { tasks: state.tasks.map((t) => (t.id === task.id ? merged : t)) };
      }
      return { tasks: [task, ...state.tasks] };
    });
  },

  removeTaskFromList: (taskId: string) => {
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== taskId),
    }));
  },
}));
