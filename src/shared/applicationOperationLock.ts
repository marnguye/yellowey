type Listener = () => void;

let active = 0;
let locked = false;
const listeners = new Set<Listener>();

function publish() {
  for (const listener of listeners) listener();
}

function begin() {
  if (locked) return null;
  active += 1;
  publish();
  let ended = false;
  return () => {
    if (!ended) {
      ended = true;
      active -= 1;
      publish();
    }
  };
}

export const applicationOperationLock = {
  isLocked: () => locked,
  isBusy: () => active > 0,
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  begin,
  run<T>(operation: () => Promise<T>): Promise<T> {
    const end = begin();
    if (!end) return Promise.reject(new Error("Application update is installing."));
    return Promise.resolve()
      .then(operation)
      .finally(() => {
        end();
      });
  },
  tryAcquire() {
    if (locked || active > 0) return null;
    locked = true;
    publish();
    let released = false;
    return () => {
      if (!released) {
        released = true;
        locked = false;
        publish();
      }
    };
  },
};
