import { expect, it } from "vitest";

import { applicationOperationLock } from "./applicationOperationLock";

it("keeps installation exclusive with in-flight operations", async () => {
  let finish: () => void = () => undefined;
  const operation = applicationOperationLock.run(
    () => new Promise<void>((resolve) => (finish = resolve)),
  );
  await Promise.resolve();
  expect(applicationOperationLock.tryAcquire()).toBeNull();
  finish();
  await operation;

  const release = applicationOperationLock.tryAcquire();
  expect(release).toBeTypeOf("function");
  expect(applicationOperationLock.isLocked()).toBe(true);
  expect(applicationOperationLock.tryAcquire()).toBeNull();
  release?.();
  expect(applicationOperationLock.isLocked()).toBe(false);
});
