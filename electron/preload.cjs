// Preload — exposes a narrow, safe API to the renderer as window.molaris.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("molaris", {
  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),
  isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
  saveFile: (filename, contents) => ipcRenderer.invoke("file:save", filename, contents),
  openFile: (accept) => ipcRenderer.invoke("file:open", accept),
  platform: () => process.platform,
});
