import type { ReactNode } from "react";

import "./AppShell.css";
import { useKeyboardInset } from "./useKeyboardInset";

interface AppShellProps {
  sidebar?: ReactNode;
  toolbar?: ReactNode;
  statusbar?: ReactNode;
  mobileNavigation?: ReactNode;
  inspector?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  sidebar,
  toolbar,
  statusbar,
  mobileNavigation,
  inspector,
  children,
}: AppShellProps) {
  const hasInspector = inspector != null;

  useKeyboardInset();

  return (
    <div className="app-shell bg-background text-primary" data-inspector-open={hasInspector}>
      {sidebar && (
        <aside
          className="app-shell__sidebar min-h-0 min-w-0 flex-col overflow-y-auto border-r border-border bg-surface-muted"
          aria-label="Calendar sidebar"
        >
          {sidebar}
        </aside>
      )}

      <div className="app-shell__workspace" data-mobile-navigation={mobileNavigation != null}>
        {toolbar && (
          <header className="app-shell__toolbar flex min-h-[var(--toolbar-height)] items-center border-b border-border bg-background px-3 py-1 min-[769px]:px-4 min-[769px]:py-2 compact:py-1">
            {toolbar}
          </header>
        )}

        <main id="main-content" className="app-shell__main relative flex flex-col">
          {children}
        </main>

        {statusbar && (
          <footer className="app-shell__statusbar min-h-[var(--statusbar-height)] items-center justify-between border-t border-border bg-surface-muted px-3 text-xs text-secondary">
            {statusbar}
          </footer>
        )}

        {mobileNavigation && (
          <nav
            className="app-shell__mobile-navigation flex min-h-[52px] items-center justify-around border-t border-border bg-background min-[769px]:hidden"
            aria-label="Mobile navigation"
          >
            {mobileNavigation}
          </nav>
        )}
      </div>

      {hasInspector && (
        <aside
          className="app-shell__inspector flex flex-col overflow-hidden bg-surface"
          aria-label="Event inspector"
        >
          {inspector}
        </aside>
      )}
    </div>
  );
}
