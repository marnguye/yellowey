import { lazy, Suspense } from "react";

import { CalendarScreen } from "../features/calendar/CalendarScreen";
import { ApplicationInfoScreen } from "../features/application-info/ApplicationInfoScreen";

import "../design-system/global.css";

const ComponentShowcase = import.meta.env.DEV
  ? lazy(() =>
      import("../design-system/showcase/ComponentShowcase").then((module) => ({
        default: module.ComponentShowcase,
      })),
    )
  : null;

export default function App() {
  if (import.meta.env.DEV) {
    const preview = new URLSearchParams(window.location.search).get("preview");

    if (preview === "components" && ComponentShowcase) {
      return (
        <Suspense fallback={<p role="status">Loading components...</p>}>
          <ComponentShowcase />
        </Suspense>
      );
    }

    if (preview === "app-info") {
      return <ApplicationInfoScreen />;
    }
  }

  return <CalendarScreen />;
}
