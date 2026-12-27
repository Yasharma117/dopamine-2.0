// ds-quality-ignore-file: playground chrome is developer tooling, not product UI.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { setProjectAnnotations } from "@storybook/react-vite";
import previewAnnotations from "../../.storybook/preview";
import "@dopamine2.0/ui/styles.css";
import "./playground.css";
import { App } from "./App";

// Same global config as Storybook (parameters, decorators, args), so stories render identically.
setProjectAnnotations([previewAnnotations]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
