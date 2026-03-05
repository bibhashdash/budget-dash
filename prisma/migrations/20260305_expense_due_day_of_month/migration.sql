-- Convert dueDate to dueDayOfMonth
ALTER TABLE "Expense" ADD COLUMN "dueDayOfMonth" INTEGER;
UPDATE "Expense" SET "dueDayOfMonth" = EXTRACT(DAY FROM "dueDate");
ALTER TABLE "Expense" ALTER COLUMN "dueDayOfMonth" SET NOT NULL;
ALTER TABLE "Expense" DROP COLUMN "dueDate";
