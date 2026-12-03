import { useEffect, useState } from "react";
import { getAppInfo, type AppInfo } from "../../platform/tauri/appInfo";
import "./ApplicationInfoScreen.css";

export function ApplicationInfoScreen() {
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    getAppInfo().then(
      (info) => active && setAppInfo(info),
      () => active && setFailed(true),
    );

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="application-info" aria-labelledby="application-name">
      <p className="application-info__eyebrow">A calm place for your time</p>
      <h1 id="application-name">{appInfo?.name ?? "Yellowey"}</h1>
      {appInfo ? (
        <p className="application-info__version">Version {appInfo.version}</p>
      ) : failed ? (
        <p className="application-info__status" role="alert">
          Application information could not be loaded.
        </p>
      ) : (
        <p className="application-info__status" role="status">
          Loading application information…
        </p>
      )}
    </section>
  );
}
