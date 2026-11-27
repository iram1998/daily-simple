import {create} from 'zustand';
import {persist} from 'zustand/middleware';
import type {AccentColor, ThemeMode} from './types';

export const DEFAULT_PINNED_TOOLS = [
  'quick-cashflow',
  'daily-scratchpad',
  'daily-checklist',
  'wa-sender',
  'hpp-calculator',
  'qr-generator',
];

interface AppState {
  theme: ThemeMode;
  accent: AccentColor;
  sidebarCollapsed: boolean;
  pinnedToolIds: string[];
  commandPaletteOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setAccent: (accent: AccentColor) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  togglePinTool: (toolId: string) => void;
  movePinnedTool: (toolId: string, direction: 'up' | 'down') => void;
  setPinnedToolIds: (ids: string[]) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  resetPreferences: () => void;
}

function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#09090b' : '#fafafa');
  }
}

function applyAccentToDocument(accent: AccentColor) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-accent', accent);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      accent: 'indigo',
      sidebarCollapsed: false,
      pinnedToolIds: DEFAULT_PINNED_TOOLS,
      commandPaletteOpen: false,

      setTheme: (theme) => {
        applyThemeToDocument(theme);
        set({theme});
      },

      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
        applyThemeToDocument(next);
        set({theme: next});
      },

      setAccent: (accent) => {
        applyAccentToDocument(accent);
        set({accent});
      },

      setSidebarCollapsed: (sidebarCollapsed) => set({sidebarCollapsed}),

      toggleSidebar: () => set((s) => ({sidebarCollapsed: !s.sidebarCollapsed})),

      togglePinTool: (toolId) =>
        set((s) => {
          const exists = s.pinnedToolIds.includes(toolId);
          return {
            pinnedToolIds: exists
              ? s.pinnedToolIds.filter((id) => id !== toolId)
              : [...s.pinnedToolIds, toolId],
          };
        }),

      movePinnedTool: (toolId, direction) =>
        set((s) => {
          const idx = s.pinnedToolIds.indexOf(toolId);
          if (idx === -1) return s;
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= s.pinnedToolIds.length) return s;
          const next = [...s.pinnedToolIds];
          const [moved] = next.splice(idx, 1);
          next.splice(targetIdx, 0, moved);
          return {pinnedToolIds: next};
        }),

      setPinnedToolIds: (pinnedToolIds) => set({pinnedToolIds}),

      setCommandPaletteOpen: (commandPaletteOpen) => set({commandPaletteOpen}),

      resetPreferences: () => {
        applyThemeToDocument('dark');
        applyAccentToDocument('indigo');
        set({
          theme: 'dark',
          accent: 'indigo',
          sidebarCollapsed: false,
          pinnedToolIds: DEFAULT_PINNED_TOOLS,
        });
      },
    }),
    {
      name: 'daily-toolbox-store',
      partialize: (state) => ({
        theme: state.theme,
        accent: state.accent,
        sidebarCollapsed: state.sidebarCollapsed,
        pinnedToolIds: state.pinnedToolIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyThemeToDocument(state.theme);
          applyAccentToDocument(state.accent);
        }
      },
    },
  ),
);
