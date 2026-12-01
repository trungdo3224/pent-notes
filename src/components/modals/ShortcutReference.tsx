import { isMacShortcutPlatform } from "../../lib/shortcuts";

type ReferenceEntry = readonly [keys: string, action: string, macKeys?: string];

const sections: Record<string, readonly ReferenceEntry[]> = {
  "Search and navigation": [
    ["Up / Down", "Move through search results or split menu items"],
    ["Enter", "Open the highlighted search result or confirm a rename"],
    [
      "Esc",
      "Close search, dialogs, menus, or the image viewer, or cancel a rename",
    ],
    ["Tab / Shift+Tab", "Move focus forward or backward"],
    [
      "Enter / Space",
      "Activate a focused button, folder, explorer item, or heading",
    ],
  ],
  "Editor movement and selection": [
    ["Arrows / Page Up / Page Down", "Move the cursor. Add Shift to select"],
    ["Home / End", "Move to the start or end of a line. Add Shift to select"],
    [
      "Ctrl+Left / Right",
      "Move by word or punctuation. Add Shift to select",
      "Option+Left / Right",
    ],
    [
      "Mod+Home / End",
      "Move to the start or end of the document. Add Shift to select",
      "Cmd+Up / Down or Cmd+Home / End",
    ],
    [
      "Alt+Left / Right",
      "Move by syntax group. Add Shift to select",
      "Ctrl+Left / Right",
    ],
    ["Mod+A", "Select all"],
    ["Alt+L", "Select the current line", "Ctrl+L"],
    ["Mod+I", "Expand the selection to the enclosing syntax"],
    ["Esc", "Collapse the selection to the cursor"],
    ["Mod+U / Alt+U", "Undo or redo a selection change", "Cmd+U / Cmd+Shift+U"],
    [
      "Mod+Shift+\\",
      "Jump to a matching bracket if this key is free in the workspace",
    ],
  ],
  "Editing Markdown and code": [
    ["Mod+C / X / V", "Copy, cut, or paste"],
    [
      "Mod+Z / Ctrl+Y",
      "Undo or redo an edit. On Linux, Ctrl+Shift+Z also redoes",
      "Cmd+Z / Cmd+Shift+Z",
    ],
    [
      "Enter / Mod+Enter",
      "Start a line or insert a blank line. Enter can continue Markdown lists and quotes",
    ],
    [
      "Backspace / Delete",
      "Delete backward or forward. Backspace can remove a list marker or an auto-inserted bracket pair",
    ],
    [
      "Ctrl+Backspace / Delete",
      "Delete a word or punctuation group",
      "Option+Backspace / Delete",
    ],
    ["Tab / Shift+Tab", "Indent or outdent"],
    ["Mod+[ / ]", "Outdent or indent if the key is free in the workspace"],
    ["Mod+Alt+\\", "Reindent the selection"],
    ["Alt+Up / Down", "Move lines. Add Shift to duplicate them"],
    ["Mod+Shift+K", "Delete the current or selected lines"],
    ["Mod+/", "Toggle comments in supported languages"],
    [
      "Alt+Shift+A",
      "Toggle block comments in supported languages",
      "Ctrl+Shift+A",
    ],
    [
      "Ctrl+M",
      "Switch Tab between indentation and moving focus",
      "Option+Shift+M",
    ],
  ],
  "Editable Markdown tables": [
    ["Tab / Shift+Tab", "Move to the next or previous cell"],
    ["Enter", "Move down in the same column"],
    ["Shift+Enter", "Insert a line break in the cell"],
  ],
};

const macEditorEntries: readonly ReferenceEntry[] = [
  ["Cmd+Left / Right", "Move to either end of a line. Add Shift to select"],
  ["Ctrl+Up / Down", "Move by a page. Add Shift to select"],
  ["Ctrl+B / F / P / N", "Move left, right, up, or down. Add Shift to select"],
  ["Ctrl+A / E", "Move to the start or end of a line. Add Shift to select"],
  ["Ctrl+D / H / K", "Delete forward, backward, or to the end of the line"],
  ["Ctrl+Option+H", "Delete the previous word or punctuation group"],
  ["Cmd+Backspace / Delete", "Delete to the start or end of the line"],
  ["Ctrl+O / T / V", "Split the line, transpose characters, or page down"],
];

export function ShortcutReference() {
  const isMac = isMacShortcutPlatform();
  const groups = {
    ...sections,
    ...(isMac ? { "Additional macOS editor keys": macEditorEntries } : {}),
    ...(import.meta.env.VITE_PENTNOTES_STORE !== "1" && {
      "Ollama Chat": [
        ["Enter", "Send the message"],
        ["Shift+Enter", "Insert a line break"],
      ] satisfies ReferenceEntry[],
    }),
  };

  return (
    <section
      className="shortcut-reference"
      aria-labelledby="shortcut-reference-title"
    >
      <h3 id="shortcut-reference-title">Shortcut reference</h3>
      <p>
        Editor and workspace keys can overlap. Change the workspace binding to
        free up the editor key.
      </p>
      {Object.entries(groups).map(([group, entries]) => (
        <details key={group}>
          <summary>{group}</summary>
          <dl>
            {entries.map(([keys, action, macKeys]) => (
              <div key={keys} className="shortcut-reference-row">
                <dt>
                  <kbd>
                    {(isMac ? (macKeys ?? keys) : keys).replace(
                      /\bMod\b/g,
                      isMac ? "Cmd" : "Ctrl",
                    )}
                  </kbd>
                </dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
    </section>
  );
}
