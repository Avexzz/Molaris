// Electron main process for Molaris.
// Loads the Vite build output (dist/) in production and the dev server in dev.

const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");

const isDev = !app.isPackaged;

/** @type {BrowserWindow | null} */
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    backgroundColor: "#090B0C",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());

  if (isDev) {
    mainWindow.loadURL(process.env.MOLARIS_DEV_URL || "http://127.0.0.1:8080");
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// --- IPC ------------------------------------------------------------------

ipcMain.on("window:minimize", () => mainWindow?.minimize());
ipcMain.on("window:maximize", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on("window:close", () => mainWindow?.close());
ipcMain.handle("window:is-maximized", () => mainWindow?.isMaximized() ?? false);

ipcMain.handle("file:save", async (_e, filename, contents) => {
  if (!mainWindow) return { ok: false };
  const result = await dialog.showSaveDialog(mainWindow, { defaultPath: filename });
  if (result.canceled || !result.filePath) return { ok: false };
  try {
    fs.writeFileSync(result.filePath, String(contents ?? ""), "utf8");
    return { ok: true, path: result.filePath };
  } catch (err) {
    console.error("file:save failed", err);
    return { ok: false };
  }
});

ipcMain.handle("file:open", async (_e, accept) => {
  if (!mainWindow) return { ok: false };
  const filters = accept
    ? [
        {
          name: "Files",
          extensions: String(accept)
            .split(",")
            .map((s) => s.replace(/^\.*/, "").trim()),
        },
      ]
    : undefined;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters,
  });
  if (result.canceled || result.filePaths.length === 0) return { ok: false };
  const filePath = result.filePaths[0];
  try {
    const contents = fs.readFileSync(filePath, "utf8");
    return { ok: true, name: path.basename(filePath), contents };
  } catch (err) {
    console.error("file:open failed", err);
    return { ok: false };
  }
});
