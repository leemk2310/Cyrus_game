import { expect } from '@playwright/test';

/**
 * Negative assertion over an observation window: the value read must not change for
 * `durationMs`. Used to prove that something does NOT happen (e.g. no extra spin request).
 */
export async function expectUnchangedFor<T>(read: () => T, durationMs: number, message: string): Promise<void> {
  const initial = read();
  const startedAt = Date.now();
  await expect
    .poll(
      () => {
        if (read() !== initial) return 'changed';
        return Date.now() - startedAt >= durationMs ? 'stable' : 'observing';
      },
      { message, timeout: durationMs + 5_000, intervals: [250] },
    )
    .toBe('stable');
}
