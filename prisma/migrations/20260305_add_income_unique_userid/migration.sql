-- AlterTable: add unique constraint on Income.userId
CREATE UNIQUE INDEX "Income_userId_key" ON "Income"("userId");
