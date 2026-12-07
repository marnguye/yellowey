export interface UpdateInstallConditions {
  editing: boolean;
  saving: boolean;
  manipulating: boolean;
  databaseBusy: boolean;
  rescheduling: boolean;
}

export function canInstallUpdate(conditions: UpdateInstallConditions): boolean {
  return (
    !conditions.editing &&
    !conditions.saving &&
    !conditions.manipulating &&
    !conditions.databaseBusy &&
    !conditions.rescheduling
  );
}
