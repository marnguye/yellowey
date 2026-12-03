import { AppShell } from "./layouts/AppShell";
import { ApplicationInfoScreen } from "../features/application-info/ApplicationInfoScreen";

export default function App() {
  return (
    <AppShell>
      <ApplicationInfoScreen />
    </AppShell>
  );
}
