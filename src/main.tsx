import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import "./styles.css";

const router = getRouter();

// TanStack Start's root shell renders a full <html> document and is normally
// hydrated against `document`. On the static SPA shell there is no SSR, so the
// client mounts itself. Prefer #root when present; otherwise mount against
// <body> so a missing container never blanks the page.
const rootElement = document.getElementById("root") ?? (document.body as HTMLElement | null);

if (rootElement && !rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
