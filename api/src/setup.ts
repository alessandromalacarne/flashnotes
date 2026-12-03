import { INestApplication, ValidationPipe } from '@nestjs/common';
import { json, type RequestHandler } from 'express';
import { TooManyAttemptsFilter } from './auth/too-many-attempts.filter.js';
import { SYNC_BODY_LIMIT } from './sync/sync.limits.js';

export function configureApp(app: INestApplication): void {
  // Body parsers run in registration order and the first one to read the
  // request wins. Scoping the larger parser to /sync keeps Nest's default
  // 100kb limit (and its smaller buffering surface) on every other route.
  app.use('/sync', syncBodyParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new TooManyAttemptsFilter());
}

// Nest skips its own JSON parser when a middleware named `jsonParser` is
// already registered, which `express.json()` would be. The wrapper keeps that
// name free so the default 100kb parser still mounts for the other routes.
function syncBodyParser(): RequestHandler {
  const parse = json({ limit: SYNC_BODY_LIMIT });

  return function parseSyncBody(request, response, next) {
    parse(request, response, next);
  };
}
