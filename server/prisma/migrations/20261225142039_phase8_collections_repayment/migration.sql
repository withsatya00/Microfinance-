-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanId" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "mode" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'recorded',
    "receiptNo" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "recordedById" TEXT,
    "recordedByRole" TEXT NOT NULL,
    "reversedById" TEXT,
    "reversedAt" DATETIME,
    "reversalReason" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Payment_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Payment_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Payment_reversedById_fkey" FOREIGN KEY ("reversedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PaymentAllocation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "paymentId" TEXT NOT NULL,
    "repaymentId" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    CONSTRAINT "PaymentAllocation_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PaymentAllocation_repaymentId_fkey" FOREIGN KEY ("repaymentId") REFERENCES "Repayment" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LateCharge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanId" TEXT NOT NULL,
    "repaymentId" TEXT,
    "amount" REAL NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'applied',
    "appliedById" TEXT NOT NULL,
    "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "waivedById" TEXT,
    "waivedAt" DATETIME,
    "waiverReason" TEXT,
    CONSTRAINT "LateCharge_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LateCharge_repaymentId_fkey" FOREIGN KEY ("repaymentId") REFERENCES "Repayment" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LateCharge_appliedById_fkey" FOREIGN KEY ("appliedById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LateCharge_waivedById_fkey" FOREIGN KEY ("waivedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PromiseToPay" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanId" TEXT NOT NULL,
    "officerId" TEXT NOT NULL,
    "promisedDate" DATETIME NOT NULL,
    "promisedAmount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME,
    CONSTRAINT "PromiseToPay_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PromiseToPay_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CashDeposit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "officerId" TEXT NOT NULL,
    "depositDate" DATETIME NOT NULL,
    "totalCashCollected" REAL NOT NULL,
    "depositReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "reconciledById" TEXT,
    "reconciledAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CashDeposit_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CashDeposit_reconciledById_fkey" FOREIGN KEY ("reconciledById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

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
    "lateChargeGraceDays" INTEGER NOT NULL DEFAULT 3
);
INSERT INTO "new_LoanProduct" ("description", "id", "indicativeRateMax", "indicativeRateMin", "loanAmountMax", "loanAmountMin", "name", "slug", "tagline", "tenureMonthsMax", "tenureMonthsMin") SELECT "description", "id", "indicativeRateMax", "indicativeRateMin", "loanAmountMax", "loanAmountMin", "name", "slug", "tagline", "tenureMonthsMax", "tenureMonthsMin" FROM "LoanProduct";
DROP TABLE "LoanProduct";
ALTER TABLE "new_LoanProduct" RENAME TO "LoanProduct";
CREATE UNIQUE INDEX "LoanProduct_slug_key" ON "LoanProduct"("slug");
CREATE TABLE "new_Repayment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanId" TEXT NOT NULL,
    "installmentNo" INTEGER NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "amount" REAL NOT NULL,
    "paidAmount" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "paidDate" DATETIME,
    "receiptNo" TEXT,
    "method" TEXT,
    CONSTRAINT "Repayment_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Repayment" ("amount", "dueDate", "id", "installmentNo", "loanId", "method", "paidDate", "receiptNo", "status") SELECT "amount", "dueDate", "id", "installmentNo", "loanId", "method", "paidDate", "receiptNo", "status" FROM "Repayment";
DROP TABLE "Repayment";
ALTER TABLE "new_Repayment" RENAME TO "Repayment";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Payment_receiptNo_key" ON "Payment"("receiptNo");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");
