import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { mergeNotes } from './sync.merge.js';
import type { SyncNote, SyncState } from './sync.types.js';

const NOTE_FIELDS = {
  id: true,
  content: true,
  groups: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} as const;

@Injectable()
export class SyncRepository {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: string): Promise<SyncState> {
    const [state, notes] = await Promise.all([
      this.prisma.syncState.findUnique({
        where: { userId },
        select: { revision: true },
      }),
      this.prisma.syncNote.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: NOTE_FIELDS,
      }),
    ]);

    return {
      revision: state?.revision ?? 0,
      notes,
    };
  }

  // The row lock serializes pushes for one account, so two devices pushing at
  // the same time merge against each other instead of overwriting a batch.
  async push(userId: string, incoming: SyncNote[]): Promise<SyncState> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "SyncState" ("userId", "revision", "updatedAt")
        VALUES (${userId}, 0, NOW())
        ON CONFLICT ("userId") DO NOTHING
      `;

      const [state] = await tx.$queryRaw<Array<{ revision: number }>>`
        SELECT "revision" FROM "SyncState" WHERE "userId" = ${userId} FOR UPDATE
      `;

      const stored = await tx.syncNote.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: NOTE_FIELDS,
      });
      const { notes, changed } = mergeNotes(stored, incoming);
      const revision = state?.revision ?? 0;

      if (changed.length === 0) {
        return { revision, notes };
      }

      for (const note of changed) {
        await tx.syncNote.upsert({
          where: { userId_id: { userId, id: note.id } },
          create: { userId, ...note },
          update: {
            content: note.content,
            groups: note.groups,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
            deletedAt: note.deletedAt,
          },
        });
      }

      await tx.syncState.update({
        where: { userId },
        data: { revision: revision + 1 },
      });

      return { revision: revision + 1, notes };
    });
  }
}
