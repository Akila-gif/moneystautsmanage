import { prisma } from './prisma.js';

export async function recordAudit(input: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  meta?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metaJson: input.meta ? JSON.stringify(input.meta) : null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch {
    // Never break primary user flow on audit write issue
  }
}
