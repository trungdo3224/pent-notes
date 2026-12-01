export const SHORTCUT_STORAGE_KEY = "pentnotes.shortcuts.v1";

export interface ShortcutBinding {
  key: string;
  shift: boolean;
}

export const shortcutDefinitions = {
  search: { label: "Search notes", binding: { key: "k", shift: false } },
  newNote: { label: "Create note", binding: { key: "n", shift: false } },
  settings: { label: "Open settings", binding: { key: ",", shift: false } },
  explorer: {
    label: "Toggle file explorer",
    binding: { key: "\\", shift: false },
  },
  catalog: {
    label: "Toggle note catalog",
    binding: { key: "]", shift: false },
  },
  navbar: { label: "Toggle top navbar", binding: { key: "\\", shift: true } },
} satisfies Record<string, { label: string; binding: ShortcutBinding }>;

export type ShortcutAction = keyof typeof shortcutDefinitions;
export type ShortcutOverrides = Partial<
  Record<ShortcutAction, ShortcutBinding>
>;

export const shortcutActions = Object.keys(
  shortcutDefinitions,
) as ShortcutAction[];

const LETTER_OR_DIGIT = /^[a-z0-9]$/;
const PUNCTUATION = new Set([
  "-",
  "=",
  "[",
  "]",
  "\\",
  ";",
  "'",
  ",",
  ".",
  "/",
]);
const SHIFTED_KEYS: Record<string, string> = {
  "!": "1",
  "@": "2",
  "#": "3",
  $: "4",
  "%": "5",
  "^": "6",
  "&": "7",
  "*": "8",
  "(": "9",
  ")": "0",
  _: "-",
  "+": "=",
  "{": "[",
  "}": "]",
  "|": "\\",
  ":": ";",
  '"': "'",
  "<": ",",
  ">": ".",
  "?": "/",
};
const TEXT_EDITING_KEYS = new Set(["a", "c", "v", "x", "y", "z"]);

function canBindKey(key: string): boolean {
  return LETTER_OR_DIGIT.test(key) || PUNCTUATION.has(key);
}

export function readShortcutEvent(
  event: KeyboardEvent,
): ShortcutBinding | null {
  if (event.ctrlKey === event.metaKey || event.altKey || event.isComposing) {
    return null;
  }

  const key =
    (event.shiftKey && SHIFTED_KEYS[event.key]) || event.key.toLowerCase();
  return canBindKey(key) ? { key, shift: event.shiftKey } : null;
}

export function getShortcut(
  action: ShortcutAction,
  overrides: ShortcutOverrides,
): ShortcutBinding {
  return overrides[action] ?? shortcutDefinitions[action].binding;
}

function sameShortcut(
  first: ShortcutBinding,
  second: ShortcutBinding,
): boolean {
  return first.key === second.key && first.shift === second.shift;
}

export function findShortcutAction(
  binding: ShortcutBinding,
  overrides: ShortcutOverrides,
): ShortcutAction | undefined {
  return shortcutActions.find((action) =>
    sameShortcut(getShortcut(action, overrides), binding),
  );
}

export function validateShortcutChange(
  action: ShortcutAction,
  binding: ShortcutBinding,
  overrides: ShortcutOverrides,
): string | null {
  if (!canBindKey(binding.key)) {
    return "Choose a letter, number, or punctuation key.";
  }
  if (TEXT_EDITING_KEYS.has(binding.key)) {
    return "That key is reserved for standard text editing.";
  }
  const existingAction = findShortcutAction(binding, overrides);
  return existingAction && existingAction !== action
    ? `Already used by ${shortcutDefinitions[existingAction].label}.`
    : null;
}

export function nextShortcutOverrides(
  action: ShortcutAction,
  binding: ShortcutBinding,
  overrides: ShortcutOverrides,
): ShortcutOverrides {
  const next = { ...overrides };
  if (sameShortcut(binding, shortcutDefinitions[action].binding)) {
    delete next[action];
  } else {
    next[action] = binding;
  }
  return next;
}

function isShortcutBinding(value: unknown): value is ShortcutBinding {
  return (
    typeof value === "object" &&
    value !== null &&
    "key" in value &&
    typeof value.key === "string" &&
    canBindKey(value.key) &&
    !TEXT_EDITING_KEYS.has(value.key) &&
    "shift" in value &&
    typeof value.shift === "boolean"
  );
}

export function loadShortcutOverrides(): ShortcutOverrides {
  try {
    const raw = localStorage.getItem(SHORTCUT_STORAGE_KEY);
    if (!raw) return {};
    const saved: unknown = JSON.parse(raw);
    if (typeof saved !== "object" || saved === null || Array.isArray(saved)) {
      return {};
    }

    let overrides: ShortcutOverrides = {};
    for (const action of shortcutActions) {
      const binding: unknown = (saved as Record<string, unknown>)[action];
      if (isShortcutBinding(binding)) {
        overrides = nextShortcutOverrides(action, binding, overrides);
      }
    }

    const bindings = shortcutActions.map((action) =>
      getShortcut(action, overrides),
    );
    const keys = new Set(bindings.map(({ key, shift }) => `${key}:${shift}`));
    return keys.size === bindings.length ? overrides : {};
  } catch {
    return {};
  }
}

export function formatShortcut(binding: ShortcutBinding, isMac: boolean) {
  const key = binding.key.toUpperCase();
  const modifiers = binding.shift ? ["Shift"] : [];
  return {
    label: [isMac ? "Cmd" : "Ctrl", ...modifiers, key].join("+"),
    aria: [isMac ? "Meta" : "Control", ...modifiers, key].join("+"),
  };
}

export function isMacShortcutPlatform(): boolean {
  return typeof navigator !== "undefined" && /mac/i.test(navigator.platform);
}
