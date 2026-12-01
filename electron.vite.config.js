import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import react from "@vitejs/plugin-react";
import { createRequire } from "node:module";
import { resolve } from "path";

// Ensure Electron runs as a GUI application during dev/preview, even when launched from an IDE/terminal
// environment that sets ELECTRON_RUN_AS_NODE=1 (such as VS Code/Antigravity/Cursor)
if (
  process.argv.some((arg) => arg.includes("dev") || arg.includes("preview"))
) {
  delete process.env.ELECTRON_RUN_AS_NODE;
  process.env.ELECTRON_EXEC_PATH ||= createRequire(import.meta.url)("electron");
}

const rendererPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: pent-file: https: http:",
  "font-src 'self' data:",
  "frame-src pent-file: data: blob:",
  "connect-src 'self' pent-file: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rolldownOptions: {
        output: { format: "cjs", entryFileNames: "[name].cjs" },
      },
    },
  },
  renderer: {
    css: {
      postcss: resolve(__dirname, "postcss.config.js"),
    },
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
    plugins: [
      react(),
      {
        name: "velmd-renderer-content-security-policy",
        apply: "build",
        transformIndexHtml: {
          order: "pre",
          handler: () => [
            {
              tag: "meta",
              attrs: {
                "http-equiv": "Content-Security-Policy",
                content: rendererPolicy,
              },
              injectTo: "head-prepend",
            },
          ],
        },
      },
    ],
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "zustand",
        "lucide-react",
        "@codemirror/state",
        "@codemirror/view",
        "@codemirror/commands",
        "@codemirror/language",
        "@codemirror/lang-markdown",
        "@lezer/markdown",
      ],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("@codemirror") || id.includes("@lezer")) {
                return "vendor-editor";
              }
              if (
                id.includes("react") ||
                id.includes("zustand") ||
                id.includes("lucide-react")
              ) {
                return "vendor-ui";
              }
            }
          },
        },
      },
    },
  },
});
