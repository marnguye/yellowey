import { check } from "@tauri-apps/plugin-updater";

import { restartApplication } from "./lifecycle";
import type { UpdateBackend, UpdateCandidate } from "../../app/updates/update.types";

export const tauriUpdateBackend: UpdateBackend = {
  async check(): Promise<UpdateCandidate | null> {
    const update = await check({
      timeout: 15_000,
      target: "darwin-universal",
    });

    if (!update) {
      return null;
    }

    return {
      currentVersion: update.currentVersion,
      version: update.version,
      notes: update.body ?? null,

      async download(onProgress) {
        let downloaded = 0;
        let total: number | undefined;

        onProgress({ type: "indeterminate" });

        await update.download(
          (event) => {
            switch (event.event) {
              case "Started":
                downloaded = 0;
                total = event.data.contentLength;
                break;

              case "Progress":
                downloaded += event.data.chunkLength;

                if (total && total > 0) {
                  onProgress({
                    type: "determinate",
                    downloaded: Math.min(downloaded, total),
                    total,
                  });
                }
                break;

              case "Finished":
                break;
            }
          },
          { timeout: 180_000 },
        );
      },

      async install() {
        await update.install();
        await restartApplication();
      },

      async dispose() {
        await update.close();
      },
    };
  },
};
