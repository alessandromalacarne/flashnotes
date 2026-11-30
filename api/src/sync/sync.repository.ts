import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { mergeNotes, type SyncNote, type SyncState } from './sync.merge.js';

interface StoredNote {
  id: string;
  content: string;
  groups: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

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
      }),
    ]);

    return {
      revision: state?.revision ?? 0,
      notes: notes.map(toSyncNote),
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
      });
      const { notes, changed } = mergeNotes(stored.map(toSyncNote), incoming);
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

function toSyncNote(note: StoredNote): SyncNote {
  return {
    id: note.id,
    content: note.content,
    groups: note.groups,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    deletedAt: note.deletedAt,
  };
}
