-- AlterTable
ALTER TABLE "Note" DROP CONSTRAINT "Note_userId_fkey";

-- AlterTable
ALTER TABLE "Group" DROP CONSTRAINT "Group_userId_fkey";

-- DropTable
DROP TABLE "_GroupToNote";

-- DropTable
DROP TABLE "Note";

-- DropTable
DROP TABLE "Group";
