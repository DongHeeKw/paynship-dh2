/** Exit zero alone is insufficient when every scenario was skipped or the artifact is absent. */
export function verifiedTestCount(result) {
  const stats = result?.stats;
  const hasRunnerErrors = result?.errors !== undefined && (!Array.isArray(result.errors) || result.errors.length > 0);
  if (hasRunnerErrors || !stats || !Number.isInteger(stats.expected) || stats.expected < 1 || stats.unexpected !== 0 || stats.skipped !== 0 || stats.flaky !== 0) {
    throw new Error('No complete passing Playwright evidence; missing/skipped/flaky/failed tests cannot certify this stage');
  }
  return stats.expected;
}
