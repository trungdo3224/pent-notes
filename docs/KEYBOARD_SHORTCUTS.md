# VelMD keyboard shortcuts

Use `Mod` as `Ctrl` on Windows and Linux, or `Cmd` on macOS. `Alt` is
`Option` on macOS. A plus sign means to press the keys together.

## Workspace

These are the defaults in both builds. In the Store release, the bindings are
fixed. In the build with **Settings > Shortcuts**, the six workspace commands
can be reassigned.

- `Mod+K` opens or closes workspace search.
- `Mod+N` creates a note after you select a folder.
- `Mod+,` opens Settings.
- `Mod+\` toggles the file explorer.
- `Mod+]` toggles the note catalog.
- `Mod+Shift+\` switches between the slim and expanded navbar. If this
  shortcut fails in the Store release on a layout that sends `|` for
  `Shift+\`, use the navbar's slim or expand button.

## Search and navigation

- In search, `Down` and `Up` move through the results and wrap at either end.
  `Enter` opens the selected note and `Esc` closes search.
- `Tab` and `Shift+Tab` move between focusable controls. `Enter` or `Space`
  activates a focused button, folder tab, tab group, explorer item, or outline
  heading. In the explorer, activating a subfolder expands or collapses it.
- In the split-pane menu, `Up` and `Down` move between items, `Enter` or
  `Space` chooses one, and `Esc` closes the menu.
- During an inline rename, `Enter` saves the name and `Esc` cancels.
- `Esc` dismisses Settings, workspace and folder dialogs, open context menus,
  the workspace note picker, and the image viewer.

## Markdown and code editors

These keys apply while the editor has focus. The loaded language determines
which syntax and comment commands are available.

### Navigation and selection

- Arrow keys move the cursor. `Page Up` and `Page Down` move by a page.
  `Home` and `End` move to line boundaries. Add `Shift` to extend the selection.
- `Ctrl+Left` and `Ctrl+Right` move by word or punctuation group. On macOS,
  use `Alt+Left` and `Alt+Right`. Add `Shift` to select.
- `Mod+Home` and `Mod+End` go to the start or end of the note. On macOS,
  `Cmd+Up` and `Cmd+Down` also do this, `Cmd+Left` and `Cmd+Right` move to
  line boundaries, and `Ctrl+Up` and `Ctrl+Down` move by a page. Add `Shift`
  to select.
- `Alt+Left` and `Alt+Right` move by syntax group on Windows and Linux.
  On macOS, use `Ctrl+Left` and `Ctrl+Right`. Add `Shift` to select.
- `Mod+A` selects all. `Alt+L` selects the current line (`Ctrl+L` on macOS).
  `Mod+I` expands the selection to the parent syntax node, and `Esc`
  collapses the selection to the cursor.
- `Mod+U` undoes a selection change. `Alt+U` redoes it (`Cmd+Shift+U` on macOS).
- The editor maps `Mod+Shift+\` to jump to the matching bracket and
  `Mod+Alt+Up` or `Mod+Alt+Down` to add a cursor. The cursor commands require
  multiple selections, which are disabled in these builds.

### Editing

- `Mod+C`, `Mod+X`, and `Mod+V` copy, cut, and paste.
- `Mod+Z` undoes an edit. Use `Ctrl+Y` to redo on Windows and Linux,
  `Cmd+Shift+Z` on macOS, or `Ctrl+Shift+Z` on Linux.
- `Enter` inserts a line and indents it as needed. In Markdown, it can also
  continue a list or quote. `Mod+Enter` inserts a blank line.
- `Backspace` and `Delete` remove text backward and forward. At a Markdown
  list or quote marker, `Backspace` can remove the marker. In code files,
  `Backspace` between an auto-inserted bracket pair can remove both.
- `Ctrl+Backspace` and `Ctrl+Delete` delete a word or punctuation group.
  On macOS, use `Alt+Backspace` and `Alt+Delete`. `Cmd+Backspace` and
  `Cmd+Delete` delete to the start and end of the line, respectively.
- `Tab` or `Mod+]` indents. `Shift+Tab` or `Mod+[` outdents.
  `Mod+Alt+\` reindents the selection.
- `Alt+Up` and `Alt+Down` move lines. Add `Shift` to duplicate lines in that
  direction. `Mod+Shift+K` deletes the selected lines or the current line.
- `Mod+/` toggles comments. `Alt+Shift+A` toggles a block comment
  (`Ctrl+Shift+A` on macOS).
- To make `Tab` move focus out of the editor, toggle tab focus mode with
  `Ctrl+M` on Windows and Linux or `Alt+Shift+M` on macOS. Press the same
  shortcut again to restore indentation.

`Mod+]` and `Mod+Shift+\` overlap with workspace shortcuts. Use `Tab` for
indentation, or reassign the matching workspace shortcut where available.
In the fixed Store build, `Mod+Shift+K` can also open search, `Mod+Shift+]`
can toggle the catalog, and `Mod+Alt+\` can toggle the explorer. Both
builds accept `Ctrl` for workspace commands on macOS, so `Ctrl+K` and
`Ctrl+N` can trigger those commands there too.

### Additional macOS editor keys

- `Ctrl+B` or `Ctrl+F` moves left or right. `Ctrl+P` or `Ctrl+N` moves up or
  down. `Ctrl+A` or `Ctrl+E` moves to the start or end of the line. Add
  `Shift` to extend the selection with these movement keys.
- `Ctrl+D` or `Ctrl+H` deletes a character forward or backward. `Ctrl+K`
  deletes to the end of the line and `Ctrl+Alt+H` deletes the previous word
  or punctuation group.
- `Ctrl+O` splits the line, `Ctrl+T` transposes characters, and `Ctrl+V`
  moves down by a page.

## Editable Markdown tables and chat

- In an editable table, `Tab` moves to the next cell and adds a row when you
  leave the last cell. `Shift+Tab` moves to the previous cell.
- `Enter` moves down in the same column, adding a row when needed.
  `Shift+Enter` inserts a line break inside the cell.
- In builds with Ollama Chat, `Enter` sends the message and `Shift+Enter`
  adds a line break. Chat is available in the direct desktop build.

## Change or reset workspace shortcuts

1. Open **Settings > Shortcuts** and choose **Change** next to a command.
2. Press `Ctrl` or `Cmd` with a letter, number, or one of the keys `-`, `=`,
   `[`, `]`, `\`, `;`, `'`, `,`, `.`, `/`. You can also hold `Shift`.
3. Press `Esc` or move focus away to cancel recording. Choose
   **Reset Defaults** to restore the original shortcuts.

Assignments apply across workspaces. Each combination can belong to one
command. `A`, `C`, `V`, `X`, `Y`, and `Z` are reserved for standard editing.
If a new shortcut overlaps an editor command, choose another key to keep
both commands accessible.
