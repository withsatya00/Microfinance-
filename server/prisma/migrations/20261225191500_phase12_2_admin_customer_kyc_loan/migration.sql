-- AlterTable
ALTER TABLE "LoanApplication" ADD COLUMN "productVersionAtSubmission" INTEGER;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_LoanProduct" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "loanAmountMin" REAL NOT NULL,
    "loanAmountMax" REAL NOT NULL,
    "tenureMonthsMin" INTEGER NOT NULL,
    "tenureMonthsMax" INTEGER NOT NULL,
    "indicativeRateMin" REAL NOT NULL,
    "indicativeRateMax" REAL NOT NULL,
    "lateChargeRatePercent" REAL,
    "lateChargeGraceDays" INTEGER NOT NULL DEFAULT 3,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "repaymentFrequency" TEXT NOT NULL DEFAULT 'monthly',
    "processingFeePercent" REAL,
    "maxFoirPercent" INTEGER,
    "updatedById" TEXT,
    CONSTRAINT "LoanProduct_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LoanProduct" ("description", "id", "indicativeRateMax", "indicativeRateMin", "lateChargeGraceDays", "lateChargeRatePercent", "loanAmountMax", "loanAmountMin", "name", "slug", "tagline", "tenureMonthsMax", "tenureMonthsMin") SELECT "description", "id", "indicativeRateMax", "indicativeRateMin", "lateChargeGraceDays", "lateChargeRatePercent", "loanAmountMax", "loanAmountMin", "name", "slug", "tagline", "tenureMonthsMax", "tenureMonthsMin" FROM "LoanProduct";
DROP TABLE "LoanProduct";
ALTER TABLE "new_LoanProduct" RENAME TO "LoanProduct";
CREATE UNIQUE INDEX "LoanProduct_slug_key" ON "LoanProduct"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
