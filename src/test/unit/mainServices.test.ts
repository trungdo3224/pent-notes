// @vitest-environment node
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createFile,
  createFolder,
  deletePath,
  readDirectoryShallow,
  readFile,
  renamePath,
  resolveLocalMediaPath,
  saveImage,
  scanFolder,
  writeFile,
} from "../../main/services/fsService.js";
describe("fsService", () => {
  let tempDir: string;

  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "pentnotes-fs-test-"));
  });

  afterAll(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("creates unique markdown/code files and folders, reads/writes content, and scans shallowly", async () => {
    const sub = await createFolder(tempDir, "Recon");
    expect(sub.name).toBe("Recon");
    expect(sub.hasChildren).toBe(false);

    const md1 = await createFile(sub.folderPath!, "Enum Notes", "# Step 1");
    const md2 = await createFile(sub.folderPath!, "Enum Notes", "# Step 2");
    expect(md1.title).toBe("Enum Notes");
    expect(md2.title).toBe("Enum Notes (1)");
    expect(md1.fileType).toBe("markdown");

    const pyFile = await createFile(sub.folderPath!, "scanner.py", "print(1)");
    expect(pyFile.fileType).toBe("code");
    expect(pyFile.title).toBe("scanner.py");

    await writeFile(md1.filePath!, "# Updated Step 1");
    expect(await readFile(md1.filePath!)).toBe("# Updated Step 1");

    await fs.mkdir(path.join(sub.folderPath!, "node_modules"), {
      recursive: true,
    });
    await fs.writeFile(
      path.join(sub.folderPath!, "node_modules", "ignored.js"),
      "x",
    );
    await fs.writeFile(path.join(sub.folderPath!, ".env"), "API_KEY=demo\n");
    await fs.writeFile(path.join(sub.folderPath!, "bundle.zip"), "PK");

    const entries = await readDirectoryShallow(sub.folderPath!);
    const names = entries.map((e) => (e.type === "folder" ? e.name : e.title));
    expect(names).toContain(".env");
    expect(names).not.toContain("node_modules");
    expect(names).not.toContain("bundle.zip");

    const scanned = await scanFolder(tempDir);
    expect(scanned.rootPath).toBe(path.resolve(tempDir));
    const reconFolder = scanned.items.find(
      (i) => i.type === "folder" && i.name === "Recon",
    );
    expect(reconFolder).toMatchObject({
      type: "folder",
      hasChildren: true,
    });
  });

  it("renames, deletes, saves images, and resolves fallback media paths", async () => {
    const folder = await createFolder(tempDir, "MediaTarget");
    const note = await createFile(folder.folderPath!, "HostNote", "body");
    const assetsSaved = await saveImage(
      folder.folderPath!,
      "screenshot.png",
      Buffer.from("pngdata").toString("base64"),
    );
    expect(assetsSaved.ok).toBe(true);
    expect(assetsSaved.relativePath).toBe("./assets/screenshot.png");

    // Fallback search locates asset stored in adjacent assets/ directory
    const missingDirectPath = path.join(
      folder.folderPath!,
      "sub",
      "screenshot.png",
    );
    const resolved = await resolveLocalMediaPath(missingDirectPath);
    expect(resolved).toBe(assetsSaved.absolutePath);

    const renamedPath = await renamePath(
      note.filePath!,
      path.join(folder.folderPath!, "RenamedNote.md"),
    );
    expect(path.basename(renamedPath)).toBe("RenamedNote.md");
    await expect(resolveLocalMediaPath(renamedPath)).resolves.toBeNull();

    await deletePath(renamedPath);
    await expect(readFile(renamedPath)).rejects.toThrow();
  });
});

describe("sessionService", () => {
  let sessionTmpRoot: string;
  let origCwd: string;
  let sessionService: typeof import("../../main/services/sessionService.js");

  beforeAll(async () => {
    origCwd = process.cwd();
    sessionTmpRoot = await fs.mkdtemp(
      path.join(os.tmpdir(), "pentnotes-sessions-test-"),
    );
    process.chdir(sessionTmpRoot);
    sessionService = await import("../../main/services/sessionService.js");
  });

  afterAll(async () => {
    process.chdir(origCwd);
    await fs.rm(sessionTmpRoot, { recursive: true, force: true });
  });

  it.each(["invalid/path", "notes draft", "NUL"])(
    "rejects invalid workspace session IDs (%s)",
    async (id) => {
      await expect(sessionService.getOrSeedSession(id)).rejects.toThrow(
        "Invalid workspace session ID.",
      );
      await expect(sessionService.saveSession(id, "Invalid")).rejects.toThrow(
        "Invalid workspace session ID.",
      );
      await expect(sessionService.deleteSession(id)).rejects.toThrow(
        "Invalid workspace session ID.",
      );
    },
  );

  it("seeds default session, saves workspace payloads with folder/note counts, clones, and protects last session", async () => {
    await sessionService.ensureSessionsDir();

    const samplePayload = JSON.stringify({
      state: {
        folders: [
          {
            id: "top-1",
            name: "Engagement",
            items: [
              { id: "n1", type: "note", title: "Scope", content: "" },
              {
                id: "f1",
                type: "folder",
                name: "Sub",
                children: [
                  { id: "n2", type: "note", title: "Creds", content: "" },
                ],
              },
            ],
          },
        ],
      },
    });

    await sessionService.saveSession("default", "Primary", samplePayload);
    const cloned = await sessionService.getOrSeedSession(
      "session-clone",
      "Red Team",
      "default",
    );
    expect(cloned.name).toBe("Red Team");
    expect(cloned.payload).toBe(samplePayload);

    const list = await sessionService.listAllSessions();
    expect(list).toHaveLength(2);
    const defaultSummary = list.find((s) => s.id === "default");
    expect(defaultSummary).toMatchObject({
      folderCount: 1,
      noteCount: 2,
    });

    await sessionService.deleteSession("session-clone");
    await expect(sessionService.deleteSession("default")).rejects.toThrow(
      "Cannot delete the only remaining session.",
    );
  });

  it("creates blank sessions with sequential names, supports cloning via createSession, and preserves payload on name-only saves", async () => {
    const before = await sessionService.getOrSeedSession("default");
    const firstBlank = await sessionService.createSession();
    expect(firstBlank.name).toBe("Session 2");
    expect(firstBlank.payload).toBe("null");

    const secondBlank = await sessionService.createSession();
    expect(secondBlank.name).toBe("Session 3");
    expect(secondBlank.payload).toBe("null");

    const cloned = await sessionService.createSession("Cloned WS", "default");
    expect(cloned.name).toBe("Cloned WS");
    expect(cloned.payload).toBe(before.payload);

    await sessionService.saveSession("default", "Renamed Primary", undefined);
    const reloadedDefault = await sessionService.getOrSeedSession("default");
    expect(reloadedDefault.name).toBe("Renamed Primary");
    expect(reloadedDefault.payload).toBe(before.payload);

    await sessionService.deleteSession(firstBlank.id);
    await sessionService.deleteSession(secondBlank.id);
    await sessionService.deleteSession(cloned.id);
  });
});
