import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@dopamine2.0/ui/styles.css"; // once, at the root: tokens, fonts and every component's styles
import { App } from "./App";

// The screen fills the viewport; the action bar pins to its bottom (ACT-02).
document.documentElement.style.height = document.body.style.height = "100%";
document.body.style.margin = "0";
document.getElementById("root")!.style.height = "100%";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
