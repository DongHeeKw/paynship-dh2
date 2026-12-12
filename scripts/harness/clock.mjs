/** Fixture process only; never changes application policy evidence or the host clock. */
export function installHistoricalClock(iso) {
  const RealDate = globalThis.Date; const anchor = RealDate.parse(iso); const started = performance.now();
  if (!Number.isFinite(anchor)) throw new Error('Invalid historical fixture clock');
  const now = () => Math.floor(anchor + performance.now() - started);
  function HarnessDate(...args) {
    if (!new.target) return new RealDate(now()).toString();
    return new RealDate(...(args.length ? args : [now()]));
  }
  Object.setPrototypeOf(HarnessDate, RealDate);
  HarnessDate.prototype = RealDate.prototype;
  // Framework wrappers copy Date's own static properties, not inherited methods.
  for (const [name, value] of Object.entries({ now, parse: RealDate.parse, UTC: RealDate.UTC })) {
    Object.defineProperty(HarnessDate, name, { value, writable: true, configurable: true });
  }
  globalThis.Date = HarnessDate;
  return () => { globalThis.Date = RealDate; };
}
