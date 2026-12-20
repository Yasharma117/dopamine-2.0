import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@dopamine2.0/ui/styles.css"; // once, at the root: tokens, fonts and every component's styles
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
