import { createRoot } from "react-dom/client";
import AppClient from "./AppClient.tsx";
import { ClientErrorBoundary } from "./components/ClientErrorBoundary";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Root element not found");

createRoot(root).render(
  <ClientErrorBoundary>
    <AppClient />
  </ClientErrorBoundary>
);
