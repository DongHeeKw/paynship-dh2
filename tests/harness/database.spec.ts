import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { db } from './helpers';
test.afterAll(() => db.$disconnect());

test('@journey real PostgreSQL raw-query conflicts match the bounded transaction retry contract', async () => {
  const key = `harness-probe:${randomUUID()}`; const bucket = new Date('2026-10-18T00:00:00.000Z');
  await db.$executeRaw`INSERT INTO purchase_quotas (key, bucket, count) VALUES (${key}, ${bucket}, 1)`;
  let readers = 0; let release!: () => void;
  const bothRead = new Promise<void>(resolve => { release = resolve; });
  const attempt = () => db.$transaction(async tx => {
    await tx.$queryRaw`SELECT count FROM purchase_quotas WHERE key=${key} AND bucket=${bucket}`;
    if (++readers === 2) release();
    await bothRead;
    return tx.$queryRaw`UPDATE purchase_quotas SET count=count+1 WHERE key=${key} AND bucket=${bucket} RETURNING count`;
  }, { isolationLevel: 'Serializable', timeout: 10000 });
  const outcomes = await Promise.allSettled([attempt(), attempt()]);
  expect(outcomes.filter(result => result.status === 'fulfilled')).toHaveLength(1);
  const failure = outcomes.find(result => result.status === 'rejected') as PromiseRejectedResult;
  expect(failure.reason).toMatchObject({ code: 'P2010', meta: { code: '40001' } });
  const rows = await db.$queryRaw<Array<{ count: number }>>`SELECT count FROM purchase_quotas WHERE key=${key} AND bucket=${bucket}`;
  expect(rows[0].count).toBe(2);
});
