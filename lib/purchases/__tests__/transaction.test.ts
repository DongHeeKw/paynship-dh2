import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
const transaction = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db/prisma', () => ({ prisma: { $transaction: transaction } }));
import { purchaseTransaction } from '../transaction';
import { consumeQuota } from '../quota';

beforeEach(() => { transaction.mockReset(); });
describe('durable concurrency boundaries', () => {
  it('bounds serialization conflict retries instead of retrying indefinitely', async () => {
    transaction.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('serialization conflict', { code: 'P2034', clientVersion: 'unit-test' }));
    await expect(purchaseTransaction(async () => 'unused')).rejects.toMatchObject({ status: 409 });
    expect(transaction).toHaveBeenCalledTimes(3);
  });
  it.each(['40001', '40P01'])('retries the whole transaction for a raw SQL conflict %s', async code => {
    transaction.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('raw query conflict', {
      code: 'P2010', clientVersion: 'unit-test', meta: { code },
    })).mockResolvedValueOnce('same durable request');
    expect(await purchaseTransaction(async () => 'same durable request')).toBe('same durable request');
    expect(transaction).toHaveBeenCalledTimes(2);
  });
  it('bounds raw SQL serialization retries and does not retry a different SQL error', async () => {
    transaction.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('raw conflict', {
      code: 'P2010', clientVersion: 'unit-test', meta: { code: '40001' },
    }));
    await expect(purchaseTransaction(async () => 'unused')).rejects.toMatchObject({ status: 409 });
    expect(transaction).toHaveBeenCalledTimes(3);
    transaction.mockReset().mockRejectedValue(new Prisma.PrismaClientKnownRequestError('raw check failure', {
      code: 'P2010', clientVersion: 'unit-test', meta: { code: '23514' },
    }));
    await expect(purchaseTransaction(async () => 'unused')).rejects.toMatchObject({ code: 'P2010' });
    expect(transaction).toHaveBeenCalledOnce();
  });
  it('does not retry unknown database failures', async () => {
    transaction.mockRejectedValue(new Error('database unavailable'));
    await expect(purchaseTransaction(async () => 'unused')).rejects.toThrow('database unavailable');
    expect(transaction).toHaveBeenCalledOnce();
  });
  it('uses serializable isolation and a finite transaction timeout', async () => {
    transaction.mockResolvedValue('result');
    expect(await purchaseTransaction(async () => 'result')).toBe('result');
    expect(transaction.mock.calls[0][1]).toEqual({ isolationLevel: 'Serializable', timeout: 10000 });
  });
  it('rejects a quota update that did not reserve capacity', async () => {
    const query = vi.fn().mockResolvedValue([]);
    await expect(consumeQuota({ $queryRaw: query } as unknown as Prisma.TransactionClient, 'submit:verified-user', 20)).rejects.toMatchObject({ status: 429 });
  });
});
