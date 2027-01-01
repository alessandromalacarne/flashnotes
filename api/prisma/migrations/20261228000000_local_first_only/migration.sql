-- The local web app is the only notes database; the server keeps auth + sync.
DROP TABLE IF EXISTS "_GroupToNote";
DROP TABLE IF EXISTS "Note";
DROP TABLE IF EXISTS "Group";
ALTER TABLE "User" DROP COLUMN IF EXISTS "isDemo";
