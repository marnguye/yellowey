import type { ConflictResolution, ConflictResolutionResult, SyncConflict } from "./account.types";

export interface ConflictRepository {
  list(accountId?: string): Promise<SyncConflict[]>;
  get(conflictId: string): Promise<SyncConflict>;
  resolve(
    conflictId: string,
    revision: string,
    resolution: ConflictResolution,
  ): Promise<ConflictResolutionResult>;
  subscribe(onChange: () => void): Promise<() => void>;
}
