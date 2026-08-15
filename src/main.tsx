import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";

// Fonts are bundled, not fetched: the app has to render identically offline.
// Three subsets, each for a reason — latin is the UI, latin-ext carries the
// Portuguese accents, greek carries ξ ν μ Δ in the formula labels.
// Weights are limited to the three the app actually asks for (400/500/600);
// synthesising the rest would smear the pixel look.
import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/press-start-2p/greek-400.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "@fontsource/jetbrains-mono/latin-600.css";
import "@fontsource/jetbrains-mono/latin-ext-400.css";
import "@fontsource/jetbrains-mono/greek-400.css";

import { router } from "./router";
import "./styles.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Molaris could not find its application root.");
}

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
