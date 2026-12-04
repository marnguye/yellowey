import type { ReactNode } from "react";

import "./AppShell.css";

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

  return (
    <div
      className="app-shell flex w-full min-w-0 overflow-hidden bg-background text-primary"
      data-inspector-open={hasInspector}
    >
      {sidebar && (
        <aside
          className="app-shell__sidebar flex min-h-0 basis-[var(--sidebar-width)] shrink-0 flex-col overflow-y-auto border-r border-border bg-surface-muted max-[768px]:hidden"
          aria-label="Calendar sidebar"
        >
          {sidebar}
        </aside>
      )}

      <div className="app-shell__workspace flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {toolbar && (
          <header className="app-shell__toolbar flex min-h-[var(--toolbar-height)] flex-none items-center gap-3 border-b border-border bg-background px-4 py-2 max-[768px]:min-h-[52px] max-[768px]:px-3">
            {toolbar}
          </header>
        )}

        <main
          id="main-content"
          className="app-shell__main relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overscroll-contain"
        >
          {children}
        </main>

        {statusbar && (
          <footer className="app-shell__statusbar flex min-h-[var(--statusbar-height)] flex-none items-center justify-between border-t border-border bg-surface-muted px-3 text-xs text-secondary max-[768px]:hidden">
            {statusbar}
          </footer>
        )}

        {mobileNavigation && (
          <nav
            className="app-shell__mobile-navigation hidden min-h-[52px] shrink-0 items-center justify-around border-t border-border bg-background max-[768px]:flex"
            aria-label="Mobile navigation"
          >
            {mobileNavigation}
          </nav>
        )}
      </div>

      {hasInspector && (
        <aside
          className="app-shell__inspector flex min-h-0 min-w-0 w-[var(--inspector-width)] basis-[var(--inspector-width)] flex-col overflow-hidden border-l border-border bg-surface max-[768px]:w-full max-[768px]:flex-1 max-[768px]:border-l-0"
          aria-label="Event inspector"
        >
          {inspector}
        </aside>
      )}
    </div>
  );
}
