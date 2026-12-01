import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../App";
import { SHORTCUT_STORAGE_KEY } from "../../lib/shortcuts";
import { useNotesStore } from "../../store/useNotesStore";
import { useShortcutPreferences } from "../../store/useShortcutPreferences";
import { resetNotesStore } from "../testUtils";

function openShortcutSettings(): void {
  fireEvent.click(screen.getByRole("button", { name: "Settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Keyboard Shortcuts" }));
}

describe("App keyboard shortcuts", () => {
  beforeEach(() => {
    resetNotesStore();
    localStorage.removeItem(SHORTCUT_STORAGE_KEY);
    useShortcutPreferences.getState().reload();
  });

  it("runs the default search, settings, and note commands", async () => {
    useNotesStore.getState().createTopFolder();
    render(<App />);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByPlaceholderText(/Search notes/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    fireEvent.keyDown(window, { key: ",", metaKey: true });
    expect(
      screen.getByRole("dialog", { name: "Application Settings" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));
    fireEvent.keyDown(window, { key: "n", ctrlKey: true });
    expect(
      await screen.findByDisplayValue("Untitled Note"),
    ).toBeInTheDocument();
  });

  it("distinguishes shifted and unshifted backslash and ignores repeats", () => {
    render(<App />);

    fireEvent.keyDown(window, { key: "|", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(window, {
      key: "|",
      ctrlKey: true,
      shiftKey: true,
      repeat: true,
    });
    expect(useNotesStore.getState().isNavbarCollapsed).toBe(true);
    expect(useNotesStore.getState().isSidebarCollapsed).toBe(false);

    fireEvent.keyDown(window, { key: "\\", ctrlKey: true });
    fireEvent.keyDown(window, { key: "]", ctrlKey: true });
    expect(useNotesStore.getState().isSidebarCollapsed).toBe(true);
    expect(useNotesStore.getState().isRightSidebarCollapsed).toBe(true);
  });

  it("rejects duplicate bindings without running a command while recording", () => {
    useNotesStore.getState().createTopFolder();
    render(<App />);
    openShortcutSettings();
    const change = screen.getByRole("button", {
      name: "Change shortcut for Search notes",
    });
    fireEvent.click(change);
    fireEvent.keyDown(change, { key: "n", ctrlKey: true });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Already used by Create note.",
    );
    expect(screen.queryByDisplayValue("Untitled Note")).not.toBeInTheDocument();
    fireEvent.keyDown(change, { key: "Escape" });
    expect(
      screen.getByRole("dialog", { name: "Application Settings" }),
    ).toBeInTheDocument();
    expect(change).toHaveAttribute("aria-pressed", "false");
  });

  it("saves a new binding, updates its hint and restores defaults", async () => {
    render(<App />);
    openShortcutSettings();
    const change = screen.getByRole("button", {
      name: "Change shortcut for Search notes",
    });
    fireEvent.click(change);
    fireEvent.keyDown(change, { key: "*", ctrlKey: true, shiftKey: true });
    expect(
      JSON.parse(localStorage.getItem(SHORTCUT_STORAGE_KEY) ?? "{}"),
    ).toEqual({ search: { key: "8", shift: true } });
    expect(
      screen.getByRole("button", { name: "Search notes" }),
    ).toHaveAttribute("aria-keyshortcuts", "Control+Shift+8");

    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(
      screen.queryByPlaceholderText(/Search notes/),
    ).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "*", ctrlKey: true, shiftKey: true });
    expect(screen.getByPlaceholderText(/Search notes/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "*", ctrlKey: true, shiftKey: true });

    openShortcutSettings();
    fireEvent.click(screen.getByRole("button", { name: "Reset Defaults" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Search notes" }),
      ).toHaveAttribute("aria-keyshortcuts", "Control+K"),
    );
  });

  it("shows the current shortcut in a tooltip on keyboard focus", async () => {
    render(<App />);
    openShortcutSettings();
    expect(screen.getByText("Shortcut reference")).toBeInTheDocument();
    const change = screen.getByRole("button", {
      name: "Change shortcut for Search notes",
    });
    fireEvent.click(change);
    fireEvent.keyDown(change, { key: "j", ctrlKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));

    fireEvent.focus(screen.getByRole("button", { name: "Search notes" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Ctrl+J");
  });

  it("ignores conflicting settings read from storage", () => {
    localStorage.setItem(
      SHORTCUT_STORAGE_KEY,
      JSON.stringify({
        search: { key: "n", shift: false },
      }),
    );
    useShortcutPreferences.getState().reload();
    expect(useShortcutPreferences.getState().overrides).toEqual({});
  });
});
