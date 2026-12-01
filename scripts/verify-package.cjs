const path = require("node:path");
const asar = require("@electron/asar");

const APP_FILES =
  /^(?:package\.json|LICENSE|PRIVACY\.md|out|out\/(?:main|preload|renderer)(?:\/.*)?|node_modules(?:\/.*)?)$/;
const PRIVATE_FILES =
  /(?:^|\/)\.env(?:\.[^/]*)?(?:\/|$)|\.(?:pfx|p12|pem|key)$/i;
const LOCAL_DATA = /(?:^|\/)(?:data|sessions)(?:\/|$)/i;
const CHAT_MARKERS =
  /ollama:(?:list-models|search-web|pull-start|chat-start)|LLM Assistant|https:\/\/ollama\.com\/api\/web_search/;

module.exports = ({ appOutDir, electronPlatformName, packager }) => {
  const resources =
    electronPlatformName === "darwin"
      ? path.join(
          appOutDir,
          `${packager.appInfo.productFilename}.app`,
          "Contents",
          "Resources",
        )
      : path.join(appOutDir, "resources");
  const archive = path.join(resources, "app.asar");
  const entries = asar
    .listPackage(archive)
    .map((name) => name.replaceAll("\\", "/").replace(/^\/+/, ""));
  const unexpected = entries.find(
    (name) =>
      !APP_FILES.test(name) ||
      PRIVATE_FILES.test(name) ||
      (name.startsWith("out/") && LOCAL_DATA.test(name)),
  );
  if (unexpected)
    throw new Error(`Unexpected file in app archive: ${unexpected}`);

  for (const name of [
    "LICENSE",
    "PRIVACY.md",
    "out/main/main.js",
    "out/preload/index.cjs",
    "out/renderer/index.html",
  ]) {
    if (!entries.includes(name))
      throw new Error(`Missing packaged file: ${name}`);
  }
  if (process.env.VITE_PENTNOTES_STORE === "1") {
    for (const name of entries.filter((entry) =>
      /^out\/.*\.[cm]?js$/.test(entry),
    )) {
      if (
        CHAT_MARKERS.test(
          asar.extractFile(archive, path.normalize(name)).toString(),
        )
      ) {
        throw new Error(`Chat code was included in the Store build: ${name}`);
      }
    }
  }
  console.log("Verified application archive contents.");
};
