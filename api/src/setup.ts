import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { TooManyAttemptsFilter } from './auth/too-many-attempts.filter.js';
import { SYNC_BODY_LIMIT } from './sync/sync.limits.js';

export function configureApp(app: INestApplication): void {
  // The Express adapter owns the body parser; register the larger JSON limit
  // before Nest's default 100kb parser so a sync push can carry a batch of
  // long notes.
  (app as NestExpressApplication).useBodyParser('json', {
    limit: SYNC_BODY_LIMIT,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new TooManyAttemptsFilter());
}
