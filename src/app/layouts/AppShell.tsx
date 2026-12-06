import { useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

import { AppShellSidebarResize } from "./AppShellSidebarResize";
import type { SidebarLayoutController } from "./useSidebarLayout";
import { useKeyboardInset } from "./useKeyboardInset";

import "./AppShell.css";

interface AppShellProps {
  sidebar?: ReactNode;
  sidebarLayout?: SidebarLayoutController;
  sidebarResizeDisabled?: boolean;
  toolbar?: ReactNode;
  statusbar?: ReactNode;
  statusbarActive?: boolean;
  page?: ReactNode;
  mobileNavigation?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  sidebar,
  sidebarLayout,
  sidebarResizeDisabled,
  toolbar,
  statusbar,
  statusbarActive = false,
  page,
  mobileNavigation,
  children,
}: AppShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);

  useKeyboardInset();

  const sidebarVisible = sidebar != null && !sidebarLayout?.layout.collapsed;

  return (
    <div
      ref={shellRef}
      className="app-shell bg-background text-primary"
      data-sidebar-visible={sidebarVisible}
      style={
        sidebarLayout
          ? ({
              "--sidebar-width": `${sidebarLayout.layout.width}px`,
            } as CSSProperties)
          : undefined
      }
    >
      {sidebarVisible && (
        <aside
          id="app-sidebar"
          className="app-shell__sidebar min-h-0 min-w-0 flex-col bg-surface-muted"
          aria-label="Sidebar"
        >
          <div className="app-shell__sidebar-content">{sidebar}</div>

          {sidebarLayout && (
            <AppShellSidebarResize
              shellRef={shellRef}
              width={sidebarLayout.layout.width}
              disabled={sidebarResizeDisabled}
              onResize={sidebarLayout.setWidth}
              onResizingChange={sidebarLayout.setResizing}
            />
          )}
        </aside>
      )}

      <div className="app-shell__workspace" data-mobile-navigation={mobileNavigation != null}>
        {toolbar && (
          <header
            className="app-shell__toolbar flex min-h-[var(--toolbar-height)] items-center bg-background px-3 py-1 min-[769px]:px-4"
            inert={page != null}
          >
            {toolbar}
          </header>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="app-shell__main relative flex flex-col outline-none"
          inert={page != null}
        >
          {children}
        </main>

        {statusbar && (
          <footer
            className="app-shell__statusbar min-h-[var(--statusbar-height)] items-center justify-between bg-surface-muted px-3 text-xs text-secondary"
            data-active={statusbarActive}
            inert={page != null}
          >
            {statusbar}
          </footer>
        )}

        {page != null && <div className="app-shell__page bg-background">{page}</div>}

        {mobileNavigation && (
          <nav
            className="app-shell__mobile-navigation flex min-h-[52px] items-center justify-around border-t border-border bg-background min-[769px]:hidden"
            aria-label="Mobile navigation"
          >
            {mobileNavigation}
          </nav>
        )}
      </div>
    </div>
  );
}
