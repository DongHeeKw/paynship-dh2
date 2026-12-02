import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { PurchaseError } from './errors';

function isRetryableConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (['P2034', 'P2002'].includes(error.code)) return true;
  // Raw quota SQL exposes PostgreSQL conflicts through P2010, rather than P2034.
  // Retry the whole transaction only for serialization failure or deadlock.
  return error.code === 'P2010' && ['40001', '40P01'].includes(String(error.meta?.code));
}

export async function purchaseTransaction<T>(action: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await prisma.$transaction(action, { isolationLevel: 'Serializable', timeout: 10000 }); }
    catch (error) {
      if (!isRetryableConflict(error)) throw error;
    }
  }
  throw new PurchaseError(409, 'Another update is in progress. Refresh and try again.');
}
