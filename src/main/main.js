import {
  app,
  BrowserWindow,
  protocol,
  net,
  ipcMain,
  session,
  shell,
} from "electron";
import { join } from "path";
import { existsSync } from "fs";
import { pathToFileURL } from "url";
import * as fsService from "./services/fsService.js";
import * as sessionService from "./services/sessionService.js";
import * as dialogService from "./services/dialogService.js";
import * as ollamaService from "./services/ollamaService.js";

// Register custom protocol privilege before app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: "pent-file",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
    },
  },
]);

function registerAbortableStreamIpc({
  startChannel,
  abortChannel,
  eventChannelPrefix,
  startStream,
  isTerminal,
}) {
  const activeStreams = new Map();

  ipcMain.on(startChannel, (event, payload) => {
    if (!isTrustedRenderer(event)) return;
    const { reqId } = payload;
    if (activeStreams.has(reqId)) {
      activeStreams.get(reqId)();
    }
    const abort = startStream(payload, (chunk) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`${eventChannelPrefix}:${reqId}`, chunk);
      }
      if (isTerminal(chunk)) {
        activeStreams.delete(reqId);
      }
    });
    activeStreams.set(reqId, abort);
  });

  ipcMain.on(abortChannel, (event, { reqId }) => {
    if (!isTrustedRenderer(event)) return;
    const abort = activeStreams.get(reqId);
    if (abort) {
      abort();
      activeStreams.delete(reqId);
    }
  });
}

function handleTrustedIpc(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedRenderer(event))
      throw new Error("Untrusted renderer request.");
    return handler(event, ...args);
  });
}

function registerIpcHandlers() {
  // Filesystem handlers
  handleTrustedIpc("fs:scan", async (_, folderPath) => {
    return await fsService.scanFolder(folderPath);
  });

  handleTrustedIpc("fs:write-file", async (_, filePath, content) => {
    return await fsService.writeFile(filePath, content);
  });

  handleTrustedIpc("fs:create-file", async (_, parentPath, name, content) => {
    return await fsService.createFile(parentPath, name, content);
  });

  handleTrustedIpc("fs:create-folder", async (_, parentPath, name) => {
    return await fsService.createFolder(parentPath, name);
  });

  handleTrustedIpc("fs:rename", async (_, oldPath, newPath) => {
    return await fsService.renamePath(oldPath, newPath);
  });

  handleTrustedIpc("fs:delete", async (_, targetPath) => {
    return await fsService.deletePath(targetPath);
  });

  handleTrustedIpc("fs:read-file", async (_, filePath) => {
    return await fsService.readFile(filePath);
  });

  handleTrustedIpc("fs:read-dir", async (_, dirPath) => {
    return await fsService.readDirectoryShallow(dirPath);
  });

  handleTrustedIpc(
    "fs:save-image",
    async (_, parentDir, fileName, base64Data) => {
      return await fsService.saveImage(parentDir, fileName, base64Data);
    },
  );

  // Sessions handlers
  handleTrustedIpc("sessions:list", async () => {
    return await sessionService.listAllSessions();
  });

  handleTrustedIpc("sessions:get", async (_, sessionId) => {
    return await sessionService.getOrSeedSession(sessionId);
  });

  handleTrustedIpc("sessions:create", async (_, { name, cloneFromId } = {}) => {
    return await sessionService.createSession(name, cloneFromId);
  });

  handleTrustedIpc("sessions:save", async (_, sessionId, name, payload) => {
    return await sessionService.saveSession(sessionId, name, payload);
  });

  handleTrustedIpc("sessions:delete", async (_, sessionId) => {
    return await sessionService.deleteSession(sessionId);
  });

  handleTrustedIpc("sessions:open-window", async (_, sessionId) => {
    let targetId =
      typeof sessionId === "string" && sessionId.trim()
        ? sessionId.trim()
        : null;
    if (!targetId || targetId === "new") {
      const created = await sessionService.createSession();
      targetId = created.id;
    }
    createWindow(targetId);
    return { ok: true, sessionId: targetId };
  });

  // Native Dialog handlers
  handleTrustedIpc("dialog:select-folder", async (event) => {
    return await dialogService.selectFolder(event.sender);
  });

  handleTrustedIpc("window:setTitleBarOverlay", (event, options) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && typeof win.setTitleBarOverlay === "function") {
      try {
        win.setTitleBarOverlay(options);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  });

  if (import.meta.env.VITE_PENTNOTES_STORE === "1") return;

  // Ollama AI Assistant handlers
  handleTrustedIpc("ollama:list-models", async (_, host) => {
    return await ollamaService.listModels(host);
  });

  handleTrustedIpc(
    "ollama:search-web",
    async (_, { query, apiKey, maxResults } = {}) => {
      return await ollamaService.searchWeb(query, { apiKey, maxResults });
    },
  );

  registerAbortableStreamIpc({
    startChannel: "ollama:pull-start",
    abortChannel: "ollama:pull-abort",
    eventChannelPrefix: "ollama:pull-progress",
    startStream: ({ host, modelName }, send) =>
      ollamaService.pullModel(host, modelName, send),
    isTerminal: (progress) =>
      progress.status === "success" ||
      progress.status === "error" ||
      progress.status === "aborted",
  });

  registerAbortableStreamIpc({
    startChannel: "ollama:chat-start",
    abortChannel: "ollama:chat-abort",
    eventChannelPrefix: "ollama:chat-chunk",
    startStream: ({ host, model, messages }, send) =>
      ollamaService.chatStream(host, { model, messages }, send),
    isTerminal: (chunk) => Boolean(chunk.done || chunk.error),
  });
}

function getAppIconPath() {
  const isWin = process.platform === "win32";
  const iconName = isWin ? "icon.ico" : "icon.png";
  const candidates = [
    join(__dirname, "../../resources", iconName),
    join(__dirname, "../../resources/icon.png"),
    join(app.getAppPath(), "resources", iconName),
    join(app.getAppPath(), "resources/icon.png"),
    join(process.resourcesPath, "resources", iconName),
    join(process.resourcesPath, iconName),
    join(process.resourcesPath, "icon.png"),
    join(__dirname, "../renderer/icon.png"),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function rendererUrl() {
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    return new URL(process.env.ELECTRON_RENDERER_URL);
  }
  return pathToFileURL(join(__dirname, "../renderer/index.html"));
}

function isInternalAppUrl(targetUrl) {
  try {
    const target = new URL(targetUrl);
    const renderer = rendererUrl();
    return (
      target.protocol === renderer.protocol &&
      target.host === renderer.host &&
      target.pathname === renderer.pathname
    );
  } catch {
    return false;
  }
}

function isTrustedRenderer(event) {
  const frame = event.senderFrame;
  return Boolean(
    frame &&
    frame === event.sender.mainFrame &&
    BrowserWindow.fromWebContents(event.sender) &&
    isInternalAppUrl(frame.url),
  );
}

function openWebLink(targetUrl) {
  const { protocol, username, password } = new URL(targetUrl);
  if (
    (protocol === "https:" || protocol === "http:") &&
    !username &&
    !password
  ) {
    void shell.openExternal(targetUrl).catch((error) => {
      console.error("Could not open web link:", error.message);
    });
  }
}

function createWindow(sessionId) {
  const isWindows = process.platform === "win32";
  const isMac = process.platform === "darwin";
  const appIcon = getAppIconPath();

  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 800,
    minHeight: 600,
    title: "VelMD",
    ...(appIcon ? { icon: appIcon } : {}),
    autoHideMenuBar: true,
    ...(isWindows || isMac
      ? {
          titleBarStyle: isMac ? "hiddenInset" : "hidden",
          ...(isWindows
            ? {
                titleBarOverlay: {
                  color: "#211c19",
                  symbolColor: "#f7f1eb",
                  height: 38,
                },
              }
            : {}),
          ...(isMac
            ? {
                trafficLightPosition: { x: 14, y: 12 },
              }
            : {}),
        }
      : {}),
    webPreferences: {
      preload: join(__dirname, "../preload/index.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Route internal session links to configured BrowserWindows; open external links in OS browser
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (isInternalAppUrl(details.url)) {
      try {
        const parsed = new URL(details.url);
        const requestedSession = parsed.searchParams.get("session");
        if (requestedSession === "new" || !requestedSession) {
          void sessionService.createSession().then((created) => {
            createWindow(created.id);
          });
        } else {
          createWindow(requestedSession);
        }
      } catch {
        createWindow();
      }
      return { action: "deny" };
    }
    openWebLink(details.url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event) => {
    if (isInternalAppUrl(event.url)) return;
    event.preventDefault();
    openWebLink(event.url);
  });
  mainWindow.webContents.on("will-redirect", (event) => {
    if (event.isMainFrame && !isInternalAppUrl(event.url))
      event.preventDefault();
  });

  mainWindow.webContents.on(
    "console-message",
    (_, level, message, line, sourceId) => {
      console.log(`[Renderer Console] ${message} (${sourceId}:${line})`);
    },
  );
  mainWindow.webContents.on(
    "did-fail-load",
    (_, errorCode, errorDescription, validatedURL) => {
      console.error(
        `[Renderer Fail Load] ${errorCode} - ${errorDescription} at ${validatedURL}`,
      );
    },
  );

  // In development, load the Vite dev server URL automatically injected by electron-vite
  const targetUrl = rendererUrl();
  if (sessionId) targetUrl.searchParams.set("session", sessionId);
  void mainWindow.loadURL(targetUrl.href);
}

app.commandLine.appendSwitch("disable-breakpad");
app.commandLine.appendSwitch("disable-component-update");

if (app.isPackaged && !app.commandLine.hasSwitch("user-data-dir")) {
  const legacyProfile = join(app.getPath("appData"), "PentNotes");
  if (
    !existsSync(join(app.getPath("userData"), "data")) &&
    existsSync(join(legacyProfile, "data"))
  ) {
    app.setPath("userData", legacyProfile);
  }
}

app.whenReady().then(() => {
  if (app.isPackaged && !process.env.PENTNOTES_DATA_DIR) {
    sessionService.setDataDir(join(app.getPath("userData"), "data"));
  }

  if (process.platform === "win32") {
    app.setAppUserModelId("com.pentnotes.app");
  }

  const canWriteClipboard = (contents, permission, url) =>
    permission === "clipboard-sanitized-write" &&
    Boolean(contents && BrowserWindow.fromWebContents(contents)) &&
    isInternalAppUrl(url);
  session.defaultSession.setPermissionCheckHandler(
    (contents, permission, origin, details) =>
      details.isMainFrame &&
      canWriteClipboard(contents, permission, details.requestingUrl ?? origin),
  );
  session.defaultSession.setPermissionRequestHandler(
    (contents, permission, respond, details) => {
      respond(
        details.isMainFrame &&
          canWriteClipboard(contents, permission, details.requestingUrl),
      );
    },
  );

  // Register custom protocol for local raw files (PDFs, images)
  protocol.handle("pent-file", async (request) => {
    try {
      const parsedUrl = new URL(request.url);
      if (parsedUrl.host !== "stream") {
        return new Response("Unknown media endpoint", { status: 404 });
      }
      const filePath = parsedUrl.searchParams.get("path");
      if (!filePath) {
        return new Response("Missing file path", { status: 400 });
      }
      const resolvedPath = await fsService.resolveLocalMediaPath(filePath);
      if (!resolvedPath) {
        return new Response("File not found", { status: 404 });
      }
      const media = await net.fetch(pathToFileURL(resolvedPath).href);
      const headers = new Headers(media.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      if (/\.svg$/i.test(resolvedPath)) {
        headers.set(
          "Content-Security-Policy",
          "default-src 'none'; style-src 'unsafe-inline'",
        );
      }
      return new Response(media.body, { status: media.status, headers });
    } catch (err) {
      return new Response(
        err instanceof Error ? err.message : "Failed to load file",
        {
          status: 500,
        },
      );
    }
  });

  registerIpcHandlers();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
