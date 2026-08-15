// Desktop bridge — safe fallbacks in the browser. The Electron preload
// script exposes `window.molaris` with real implementations backed by IPC.

type DesktopBridge = {
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  isMaximized: () => Promise<boolean>;
  saveFile: (filename: string, contents: string) => Promise<{ ok: boolean; path?: string }>;
  openFile: (accept?: string) => Promise<{ ok: boolean; name?: string; contents?: string }>;
  platform: () => "web" | "win32" | "darwin" | "linux";
};

declare global {
  interface Window {
    molaris?: Partial<DesktopBridge>;
  }
}

const isBrowser = typeof window !== "undefined";

function browserSaveFile(filename: string, contents: string) {
  if (!isBrowser) return Promise.resolve({ ok: false });
  try {
    const blob = new Blob([contents], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return Promise.resolve({ ok: true, path: filename });
  } catch {
    return Promise.resolve({ ok: false });
  }
}

function browserOpenFile(
  accept = ".txt,.json,.md",
): Promise<{ ok: boolean; name?: string; contents?: string }> {
  if (!isBrowser) return Promise.resolve({ ok: false });
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve({ ok: false });
      const reader = new FileReader();
      reader.onload = () =>
        resolve({ ok: true, name: file.name, contents: String(reader.result ?? "") });
      reader.onerror = () => resolve({ ok: false });
      reader.readAsText(file);
    };
    input.click();
  });
}

function callBridge(fn: keyof DesktopBridge) {
  if (!isBrowser) return;
  const bridge = window.molaris;
  const target = bridge?.[fn];
  if (typeof target === "function") {
    (target as () => void)();
  }
}

export const desktop: DesktopBridge = {
  minimize: () => callBridge("minimize"),
  maximize: () => callBridge("maximize"),
  close: () => callBridge("close"),
  isMaximized: async () => (await window.molaris?.isMaximized?.()) ?? false,
  saveFile: (name, contents) =>
    window.molaris?.saveFile?.(name, contents) ?? browserSaveFile(name, contents),
  openFile: (accept) => window.molaris?.openFile?.(accept) ?? browserOpenFile(accept),
  platform: () => window.molaris?.platform?.() ?? "web",
};

export const isElectron = () => isBrowser && Boolean(window.molaris?.platform);
