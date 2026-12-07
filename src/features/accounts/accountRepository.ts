import type { CalendarAccount, CalendarSyncReport, GoogleSetupStatus } from "./account.types";

export interface AccountRepository {
  list(): Promise<CalendarAccount[]>;
  setupStatus(): Promise<GoogleSetupStatus>;
  connectGoogle(): Promise<CalendarAccount>;
  reconnect(id: string): Promise<CalendarAccount>;
  cancelGoogle(): Promise<void>;
  disconnect(id: string): Promise<boolean>;
  synchronize(id: string): Promise<CalendarSyncReport>;
  subscribe(onChange: () => void): Promise<() => void>;
}
