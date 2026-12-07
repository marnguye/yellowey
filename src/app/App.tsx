import { isTauri } from "@tauri-apps/api/core";
import { lazy, Suspense } from "react";

import { PreferencesProvider } from "./preferences/PreferencesProvider";
import { AppearanceSelect } from "../features/settings/AppearanceSelect";
import { CalendarScreen } from "../features/calendar/CalendarScreen";
import { ApplicationInfoScreen } from "../features/application-info/ApplicationInfoScreen";
import { createMemoryEventRepository } from "../features/events/repositories/memoryEventRepository";
import { tauriEventRepository } from "../platform/tauri/tauriEventRepository";

import { UpdateProvider } from "./updates/updateProvider";
import { UpdateSnackbar } from "../features/updates/UpdateSnackbar";

import "../design-system/global.css";

const ComponentShowcase = import.meta.env.DEV
  ? lazy(() =>
      import("../design-system/showcase/ComponentShowcase").then((module) => ({
        default: module.ComponentShowcase,
      })),
    )
  : null;

const eventRepository =
  import.meta.env.DEV && !isTauri() ? createMemoryEventRepository() : tauriEventRepository;

export default function App() {
  return (
    <PreferencesProvider>
      <UpdateProvider>
        <AppView />
        <UpdateSnackbar />
      </UpdateProvider>
    </PreferencesProvider>
  );
}

function AppView() {
  if (import.meta.env.DEV) {
    const preview = new URLSearchParams(window.location.search).get("preview");

    if (preview === "components" && ComponentShowcase) {
      return (
        <Suspense fallback={<p role="status">Loading components...</p>}>
          <ComponentShowcase appearance={<AppearanceSelect />} />
        </Suspense>
      );
    }

    if (preview === "app-info") {
      return <ApplicationInfoScreen />;
    }
  }

  return <CalendarScreen repository={eventRepository} />;
}
