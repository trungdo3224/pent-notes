# VelMD

A local Markdown workspace with split panes, linked folders, and document viewing.

![VelMD workspace with two notes open side by side](docs/screenshots/split-editor-overview.png)

## Recorded demo

![VelMD demo showing folder linking, Markdown notes, split panes, search, tags, themes, and keyboard shortcuts](docs/demo/velmd-walkthrough.gif)

Recorded from the Windows portable build of VelMD 1.1.1 using sample notes. The walkthrough shows adding an existing folder, opening two notes side by side, finding a note by title, browsing tags, changing the theme, and opening the shortcut reference.

## Features

- Link a folder on disk and browse its Markdown, code, image, and PDF files.
- Edit Markdown with live formatting, syntax-highlighted code blocks, tables, and checklists.
- Split the editor right or down, switch the file in each pane, and resize the panes.
- Follow headings in Outline, browse tags, and inspect note information.
- Connect related notes with `[[wikilinks]]` and the note picker.
- Choose Warm Espresso, Deep Slate, or Warm Linen, and adjust fonts and sizing.
- Customize workspace keyboard shortcuts in Settings and see current bindings in button tooltips.

## Current release limitations

The current demo has confirmed data-loss issues. Use sample notes while testing.

- Notes created in a VelMD workspace folder can reopen with an empty body after a reload.
- Reloading before the linked-file autosave completes can discard the latest edit.
- Search matches note titles, top-level folder names, and the first 140 characters of loaded content. Content in unopened linked files and nested folder names are currently missed.
- PDFs display inline, but the PDF toolbar's **Open in Tab** action currently does nothing in the Windows app.

These issues remain open and should be resolved before publishing the Store release.

## Getting started

Use **Add Existing Folder** on the empty workspace to open a folder of existing files. The top navigation's **+** menu also provides folder import and creation actions. Linked files stay in their original folders.

To read two documents together, open **Split editor options**, choose **Split Right** or **Split Down**, then use **Switch file** in a pane header to choose its document.

![Search results for a note title](docs/screenshots/search-modal.png)

Open search with `Ctrl+K` on Windows or `Cmd+K` on macOS. Type a note title, use the arrow keys to select a result, and press Enter to open it.

![Tags for the active note in the catalog sidebar](docs/screenshots/tags-catalog.png)

Use the right sidebar's **Outline**, **Tags**, and **Info** tabs to navigate and inspect the active note.

![VelMD theme settings](docs/screenshots/settings-modal.png)

Open Settings with `Ctrl+,` on Windows or `Cmd+,` on macOS. **Theme** changes the color palette, **Fonts** adjusts typography, and **Shortcuts** contains customizable workspace bindings and an expandable editor shortcut reference. Hover over or focus toolbar buttons to see their current shortcuts. The full reference is in the [keyboard shortcuts guide](docs/KEYBOARD_SHORTCUTS.md).

## Development

Install a current Node.js LTS release and npm, then run the following commands.

```sh
git clone https://github.com/trungdo3224/pent-notes.git
cd pent-notes
npm ci
npm run dev:electron
```

`npm run dev` starts the browser renderer. Use the Electron command to test native filesystem and window behavior.

```sh
npm test
npm run build:electron
npm run preview:electron
```

`npm test` runs TypeScript checks, ESLint, and the test suite. The build command bundles the Electron main process, preload, and renderer. The preview command opens that build.

## Windows packages

```sh
npm run package
npm run package:store
```

The desktop packaging command produces a Windows installer. The Store command builds the x64 MSIX in `dist/store`. Packaging produces a local artifact. Store certification and submission are separate release steps, and the current limitations listed here still require fixes.

## Project structure

- `src/components` contains the editor, file explorer, catalog, panes, and dialogs.
- `src/store` contains workspace state and its persistence workflows.
- `src/lib` contains filesystem access, sessions, shortcuts, and editor utilities.
- `src/main` and `src/preload` provide the Electron host and renderer bridge.
- `src/themes.ts` and `src/styles` define the palettes and application styles.
- `src/test` contains unit and integration checks.

See the [privacy policy](PRIVACY.md) for local data and network behavior. VelMD is licensed under the [MIT License](LICENSE).
