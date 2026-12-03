/** Local fixture synchronization only: one response, an explicit release, a hard deadline. */
export function createResponseGate({ schedule = setTimeout, cancel = clearTimeout } = {}) {
  let armed = false; let active;
  return {
    arm() {
      if (armed || active) throw new Error('A fixture response is already held or armed');
      armed = true;
    },
    status: () => active ? 'waiting' : armed ? 'armed' : 'idle',
    wait() {
      if (!armed) return Promise.resolve();
      armed = false;
      return new Promise((resolve, reject) => {
        const pending = { resolve, timer: undefined }; active = pending;
        pending.timer = schedule(() => {
          if (active !== pending) return;
          active = undefined;
          reject(Object.assign(new Error('Synthetic provider response deadline exceeded'), { status: 503 }));
        }, 10000);
      });
    },
    release() {
      armed = false;
      const pending = active; active = undefined;
      if (pending) { cancel(pending.timer); pending.resolve(); }
    },
  };
}
