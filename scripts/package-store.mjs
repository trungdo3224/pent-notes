import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const privacyUrl = "https://velmd-privacy.shaddytick.chatgpt.site";
const { version } = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
);

if (process.platform !== "win32")
  throw new Error("Build the Store package on Windows.");
if (
  !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version) ||
  version.split(".").some((part) => Number(part) > 65535)
) {
  throw new Error("Invalid MSIX version.");
}

const output = join(root, "dist", "store", `VelMD-${version}-x64.msix`);
const scratchParent = join(root, ".cache");
mkdirSync(scratchParent, { recursive: true });
mkdirSync(dirname(output), { recursive: true });
const scratch = mkdtempSync(join(scratchParent, "store-stage-"));
const options = {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_PENTNOTES_STORE: "1",
    VITE_PENTNOTES_PRIVACY_URL: privacyUrl,
    WINAPP_CLI_TELEMETRY_OPTOUT: "1",
  },
};

function runNode(entry, args) {
  execFileSync(
    process.execPath,
    [join(root, "node_modules", entry), ...args],
    options,
  );
}

function runWinApp(args) {
  const directory = join(root, "node_modules", "@microsoft", "winappcli");
  const { bin } = JSON.parse(
    readFileSync(join(directory, "package.json"), "utf8"),
  );
  const executable = join(
    directory,
    typeof bin === "string" ? bin : bin.winapp,
  );
  if (extname(executable) === ".exe") execFileSync(executable, args, options);
  else execFileSync(process.execPath, [executable, ...args], options);
}

try {
  const appDir = join(scratch, "win-unpacked");
  const electronDist = join(root, "node_modules", "electron", "dist");
  if (!existsSync(join(electronDist, "electron.exe"))) {
    runNode("electron/install.js", []);
  }
  runNode("electron-vite/bin/electron-vite.js", ["build"]);
  runNode("electron-builder/cli.js", [
    "--win",
    "dir",
    "--x64",
    "--publish",
    "never",
    `--config.electronDist=${electronDist}`,
    `--config.directories.output=${scratch}`,
  ]);
  const manifestPath = join(appDir, "Package.appxmanifest");
  const template = readFileSync(
    join(root, "resources/store/Package.appxmanifest"),
    "utf8",
  );
  writeFileSync(manifestPath, template.replace("{{VERSION}}", `${version}.0`));
  runWinApp([
    "manifest",
    "update-assets",
    join(root, "resources/icon.png"),
    "--manifest",
    manifestPath,
  ]);
  runWinApp(["pack", appDir, "--manifest", manifestPath, "--output", output]);
  console.log(`Created ${output}`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
