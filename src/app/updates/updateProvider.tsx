import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { isTauri } from "@tauri-apps/api/core";

import { usePreferences } from "../preferences/PreferencesProvider";
import { getAppInfo } from "../../platform/tauri/appInfo";
import { acknowledgeNativeQuit, quitApplication } from "../../platform/tauri/lifecycle";
import { tauriUpdateBackend } from "../../platform/tauri/updater";
import { supportsAutomaticUpdates } from "./updatePolicy";
import { UpdateContext } from "./updateContext";
import { createUpdateManager } from "./updateManager";

const CHECK_INTERVAL = 6 * 60 * 60 * 1000;

export function UpdateProvider({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences();
  const [supported, setSupported] = useState(false);
  const [manager] = useState(() => createUpdateManager(tauriUpdateBackend));
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const automatic = useRef(preferences.automaticPatchUpdates);
  const installSafety = useRef<(() => (() => void) | null) | null>(null);
  const state = useSyncExternalStore(
    (listener) => manager.subscribe(listener),
    () => manager.getSnapshot(),
    () => manager.getSnapshot(),
  );

  useEffect(() => {
    automatic.current = preferences.automaticPatchUpdates;
  }, [preferences.automaticPatchUpdates]);

  useEffect(() => {
    const native = isTauri();
    if (!import.meta.env.PROD || !native) return undefined;

    let active = true;
    void getAppInfo().then(
      (info) =>
        active &&
        setSupported(supportsAutomaticUpdates(import.meta.env.PROD, native, info.platform)),
      () => active && setSupported(false),
    );
    return () => {
      active = false;
      void manager.dispose();
    };
  }, [manager]);

  const check = useCallback(async () => {
    if (supported) await manager.check(() => automatic.current);
  }, [manager, supported]);

  const manualCheck = useCallback(async () => {
    setDismissedVersion(null);
    await check();
  }, [check]);

  const download = useCallback(async () => {
    if (supported) {
      setDismissedVersion(null);
      await manager.download();
    }
  }, [manager, supported]);

  const install = useCallback(
    () => manager.install(() => installSafety.current?.() ?? null),
    [manager],
  );

  const requestQuit = useCallback(async () => {
    try {
      await acknowledgeNativeQuit();
    } catch {
      return;
    }
    if (state.status === "installing") return;
    if (supported && manager.isAutomaticPatchReady() && automatic.current) {
      if (
        await manager.install(
          () => installSafety.current?.() ?? null,
          true,
          () => automatic.current,
        )
      ) {
        return;
      }
    }
    await quitApplication().catch(() => undefined);
  }, [manager, state.status, supported]);

  const registerInstallSafety = useCallback((guard: () => (() => void) | null) => {
    installSafety.current = guard;
    return () => {
      if (installSafety.current === guard) installSafety.current = null;
    };
  }, []);

  useEffect(() => {
    if (!supported) return;
    const initial = window.setTimeout(() => void check(), 3_000);
    const interval = window.setInterval(() => void check(), CHECK_INTERVAL);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [supported, check]);

  const version = "update" in state ? state.update.version : null;
  const dismiss = useCallback(() => setDismissedVersion(version), [version]);
  const value = useMemo(
    () => ({
      supported,
      state,
      dismissed: version !== null && dismissedVersion === version,
      check: manualCheck,
      download,
      install,
      requestQuit,
      registerInstallSafety,
      dismiss,
    }),
    [
      supported,
      state,
      version,
      dismissedVersion,
      manualCheck,
      download,
      install,
      requestQuit,
      registerInstallSafety,
      dismiss,
    ],
  );

  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>;
}
