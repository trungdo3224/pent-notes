import { useState, type KeyboardEvent } from "react";
import { RotateCcw } from "lucide-react";
import {
  formatShortcut,
  getShortcut,
  isMacShortcutPlatform,
  readShortcutEvent,
  shortcutActions,
  shortcutDefinitions,
  type ShortcutAction,
} from "../../lib/shortcuts";
import { useShortcutPreferences } from "../../store/useShortcutPreferences";
import { ShortcutReference } from "./ShortcutReference";

const MODIFIER_KEYS = new Set(["Control", "Meta", "Shift", "Alt"]);

export function ShortcutSettings() {
  const overrides = useShortcutPreferences((state) => state.overrides);
  const assign = useShortcutPreferences((state) => state.assign);
  const reset = useShortcutPreferences((state) => state.reset);
  const [recording, setRecording] = useState<ShortcutAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isMac = isMacShortcutPlatform();

  const capture = (
    event: KeyboardEvent<HTMLButtonElement>,
    action: ShortcutAction,
  ) => {
    if (recording !== action || event.key === "Tab") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      setRecording(null);
      setError(null);
      return;
    }
    if (event.repeat || MODIFIER_KEYS.has(event.key)) return;

    const binding = readShortcutEvent(event.nativeEvent);
    const message = binding
      ? assign(action, binding)
      : "Press Ctrl or Command with a letter, number, or punctuation key.";
    setError(message);
    if (!message) setRecording(null);
  };

  return (
    <div className="settings-tab-pane settings-shortcuts-pane">
      <div className="settings-pane-intro">
        <div className="settings-intro-row">
          <div>
            <h3>Keyboard Shortcuts</h3>
            <p>
              These bindings apply across workspaces. Choose Change to record a
              new key.
            </p>
          </div>
          <button
            type="button"
            className="settings-reset-btn"
            disabled={Object.keys(overrides).length === 0}
            onClick={() => {
              setRecording(null);
              setError(reset());
            }}
          >
            <RotateCcw size={13} strokeWidth={2} />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {recording && (
        <p
          id="shortcut-capture-hint"
          className="shortcut-capture-hint"
          role="status"
        >
          Press Ctrl or Command with a key. Shift is optional. Esc cancels.
        </p>
      )}
      {error && (
        <p className="shortcut-capture-error" role="alert">
          {error}
        </p>
      )}

      <ul className="settings-shortcut-list">
        {shortcutActions.map((action) => {
          const { label } = shortcutDefinitions[action];
          const shortcut = formatShortcut(
            getShortcut(action, overrides),
            isMac,
          );
          const isRecording = recording === action;
          return (
            <li className="settings-shortcut-row" key={action}>
              <span>{label}</span>
              <kbd>{shortcut.label}</kbd>
              <button
                type="button"
                className="settings-reset-btn"
                aria-label={`Change shortcut for ${label}`}
                aria-pressed={isRecording}
                aria-describedby={
                  isRecording ? "shortcut-capture-hint" : undefined
                }
                data-shortcut-capture={isRecording ? "" : undefined}
                onClick={() => {
                  setRecording(isRecording ? null : action);
                  setError(null);
                }}
                onBlur={() => {
                  if (isRecording) {
                    setRecording(null);
                    setError(null);
                  }
                }}
                onKeyDown={(event) => capture(event, action)}
              >
                {isRecording ? "Press keys..." : "Change"}
              </button>
            </li>
          );
        })}
      </ul>
      <ShortcutReference />
    </div>
  );
}
