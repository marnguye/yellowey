import type { ReactNode } from "react";
import "./AppShell.css";

export function AppShell({ children }: { children: ReactNode }) {
  return <main className="app-shell">{children}</main>;
}
