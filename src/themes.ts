const THEME_STORAGE_KEY = "pentnotes.theme.v1";

export const themes = [
  {
    id: "espresso",
    name: "Warm Espresso",
    mode: "dark",
    description: "Coffee browns with muted copper and soft sage.",
  },
  {
    id: "slate",
    name: "Deep Slate",
    mode: "dark",
    description: "Layered blue-gray with dusty teal and soft blue.",
  },
  {
    id: "linen",
    name: "Warm Linen",
    mode: "light",
    description: "Oat paper with terracotta and quiet green accents.",
  },
] as const;

export type ThemeId = (typeof themes)[number]["id"];

const LEGACY_THEME_MAP: Record<string, ThemeId> = {
  midnight: "espresso",
  ember: "espresso",
  evergreen: "slate",
  parchment: "linen",
  glacier: "linen",
  rosewood: "linen",
};

export function initialTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) {
      if (raw in LEGACY_THEME_MAP) {
        return LEGACY_THEME_MAP[raw];
      }
      const found = themes.find((t) => t.id === raw);
      if (found) return found.id;
    }
  } catch {
    // Ignore storage read errors
  }
  return "espresso";
}

export function applyTheme(id: ThemeId): void {
  const theme = themes.find((item) => item.id === id) ?? themes[0];
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  root.style.colorScheme = theme.mode;

  if (typeof window !== "undefined" && window.electronAPI) {
    root.classList.add("app-is-electron");
    const palette = getComputedStyle(root);
    void window.electronAPI.window?.setTitleBarOverlay?.({
      color: palette.getPropertyValue("--paper").trim(),
      symbolColor: palette.getPropertyValue("--ink").trim(),
    });
  }
}

export function saveTheme(id: ThemeId): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Ignore storage write errors
  }
}
