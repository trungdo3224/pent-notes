import { create } from "zustand";
import {
  formatShortcut,
  getShortcut,
  isMacShortcutPlatform,
  loadShortcutOverrides,
  nextShortcutOverrides,
  SHORTCUT_STORAGE_KEY,
  validateShortcutChange,
  type ShortcutAction,
  type ShortcutBinding,
  type ShortcutOverrides,
} from "../lib/shortcuts";

interface ShortcutPreferences {
  overrides: ShortcutOverrides;
  assign: (action: ShortcutAction, binding: ShortcutBinding) => string | null;
  reset: () => string | null;
  reload: () => void;
}

function saveOverrides(overrides: ShortcutOverrides): string | null {
  try {
    localStorage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(overrides));
    return null;
  } catch {
    return "Shortcut settings could not be saved.";
  }
}

export const useShortcutPreferences = create<ShortcutPreferences>(
  (set, get) => {
    const commit = (overrides: ShortcutOverrides) => {
      const error = saveOverrides(overrides);
      if (!error) set({ overrides });
      return error;
    };

    return {
      overrides: loadShortcutOverrides(),
      assign: (action, binding) => {
        const { overrides } = get();
        return (
          validateShortcutChange(action, binding, overrides) ??
          commit(nextShortcutOverrides(action, binding, overrides))
        );
      },
      reset: () => commit({}),
      reload: () => set({ overrides: loadShortcutOverrides() }),
    };
  },
);

export function useShortcutHint(action: ShortcutAction) {
  const binding = useShortcutPreferences((state) =>
    getShortcut(action, state.overrides),
  );
  return formatShortcut(binding, isMacShortcutPlatform());
}
