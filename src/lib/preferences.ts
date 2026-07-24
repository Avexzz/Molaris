import { useEffect, useState } from "react";

export type Density = "compact" | "cozy" | "comfy";

export type Preferences = {
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
  density: Density;
};

const KEY = "molaris.preferences.v1";

const defaults: Preferences = {
  sidebarCollapsed: false,
  reducedMotion: false,
  density: "cozy",
};

function read(): Preferences {
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function write(p: Preferences) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* noop */
  }
}

type Listener = (p: Preferences) => void;
const listeners = new Set<Listener>();
let state: Preferences | null = null;

function ensure(): Preferences {
  if (state === null) state = read();
  return state;
}

export function getPreferences(): Preferences {
  return ensure();
}

export function setPreferences(patch: Partial<Preferences>) {
  const next = { ...ensure(), ...patch };
  state = next;
  write(next);
  listeners.forEach((l) => l(next));
}

export function usePreferences(): [Preferences, (patch: Partial<Preferences>) => void] {
  const [prefs, setPrefs] = useState<Preferences>(() =>
    typeof window === "undefined" ? defaults : ensure(),
  );
  useEffect(() => {
    setPrefs(ensure());
    const l: Listener = (p) => setPrefs(p);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return [prefs, setPreferences];
}
