-- CreateTable
CREATE TABLE "FieldVisitDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fileName" TEXT,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FieldVisitDocument_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "FieldVisit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CommissionRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "earnerType" TEXT NOT NULL,
    "productId" TEXT,
    "calcType" TEXT NOT NULL,
    "fixedAmount" REAL,
    "ratePercent" REAL,
    "eligibilityEvent" TEXT NOT NULL DEFAULT 'disbursement',
    "effectiveFrom" DATETIME NOT NULL,
    "effectiveTo" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommissionRule_productId_fkey" FOREIGN KEY ("productId") REFERENCES "LoanProduct" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CommissionRule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "officerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" DATETIME,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "relatedType" TEXT,
    "relatedId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    CONSTRAINT "Task_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DailyWorkReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "officerId" TEXT NOT NULL,
    "reportDate" DATETIME NOT NULL,
    "visitsCompleted" INTEGER NOT NULL DEFAULT 0,
    "leadsContacted" INTEGER NOT NULL DEFAULT 0,
    "applicationsHandled" INTEGER NOT NULL DEFAULT 0,
    "collectionsAmount" REAL NOT NULL DEFAULT 0,
    "summary" TEXT NOT NULL,
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DailyWorkReport_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Target" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "officerId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "targetValue" REAL NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Target_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Target_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DsaPartnerProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "panMasked" TEXT NOT NULL,
    "aadhaarMasked" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "firmName" TEXT,
    "referralCode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "approvedById" TEXT,
    "approvedAt" DATETIME,
    "rejectionReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DsaPartnerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DsaPartnerProfile_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Commission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "officerId" TEXT,
    "partnerId" TEXT,
    "ruleId" TEXT,
    "loanId" TEXT,
    "applicationId" TEXT,
    "month" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sourceDescription" TEXT NOT NULL,
    "calcTypeSnapshot" TEXT,
    "rateOrAmountSnapshot" REAL,
    "eligibilityEvent" TEXT NOT NULL DEFAULT 'disbursement',
    "approvedById" TEXT,
    "approvedAt" DATETIME,
    "payableAt" DATETIME,
    "paidById" TEXT,
    "paidAt" DATETIME,
    "payoutReference" TEXT,
    "idempotencyKey" TEXT,
    "reversedById" TEXT,
    "reversedAt" DATETIME,
    "reversalReason" TEXT,
    "adjustmentOfId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Commission_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "DsaPartnerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "CommissionRule" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "LoanApplication" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_reversedById_fkey" FOREIGN KEY ("reversedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Commission_adjustmentOfId_fkey" FOREIGN KEY ("adjustmentOfId") REFERENCES "Commission" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Commission" ("amount", "createdAt", "id", "month", "officerId", "sourceDescription", "status") SELECT "amount", "createdAt", "id", "month", "officerId", "sourceDescription", "status" FROM "Commission";
DROP TABLE "Commission";
ALTER TABLE "new_Commission" RENAME TO "Commission";
CREATE UNIQUE INDEX "Commission_idempotencyKey_key" ON "Commission"("idempotencyKey");
CREATE UNIQUE INDEX "Commission_loanId_ruleId_key" ON "Commission"("loanId", "ruleId");
CREATE TABLE "new_FieldVisit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "officerId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "scheduledDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "checkInAt" DATETIME,
    "checkOutAt" DATETIME,
    "gpsVerified" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "nextFollowUpDate" DATETIME,
    "gpsConsentGiven" BOOLEAN NOT NULL DEFAULT false,
    "gpsLat" REAL,
    "gpsLng" REAL,
    "surveyType" TEXT,
    "estimatedIncome" REAL,
    "dwellingOrBusinessType" TEXT,
    "verificationReport" TEXT,
    CONSTRAINT "FieldVisit_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FieldVisit_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_FieldVisit" ("checkInAt", "checkOutAt", "customerId", "gpsVerified", "id", "nextFollowUpDate", "notes", "officerId", "purpose", "scheduledDate", "status") SELECT "checkInAt", "checkOutAt", "customerId", "gpsVerified", "id", "nextFollowUpDate", "notes", "officerId", "purpose", "scheduledDate", "status" FROM "FieldVisit";
DROP TABLE "FieldVisit";
ALTER TABLE "new_FieldVisit" RENAME TO "FieldVisit";
CREATE TABLE "new_Lead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assignedOfficerId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT,
    "productId" TEXT,
    "requestedAmount" REAL,
    "city" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "notes" TEXT,
    "nextFollowUpDate" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'officer',
    "referredByPartnerId" TEXT,
    "convertedApplicationId" TEXT,
    CONSTRAINT "Lead_assignedOfficerId_fkey" FOREIGN KEY ("assignedOfficerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Lead_productId_fkey" FOREIGN KEY ("productId") REFERENCES "LoanProduct" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Lead_referredByPartnerId_fkey" FOREIGN KEY ("referredByPartnerId") REFERENCES "DsaPartnerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Lead_convertedApplicationId_fkey" FOREIGN KEY ("convertedApplicationId") REFERENCES "LoanApplication" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Lead" ("assignedOfficerId", "city", "createdAt", "email", "fullName", "id", "mobile", "nextFollowUpDate", "notes", "priority", "productId", "requestedAmount", "status", "updatedAt") SELECT "assignedOfficerId", "city", "createdAt", "email", "fullName", "id", "mobile", "nextFollowUpDate", "notes", "priority", "productId", "requestedAmount", "status", "updatedAt" FROM "Lead";
DROP TABLE "Lead";
ALTER TABLE "new_Lead" RENAME TO "Lead";
CREATE UNIQUE INDEX "Lead_convertedApplicationId_key" ON "Lead"("convertedApplicationId");
CREATE TABLE "new_Loan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "applicationId" TEXT,
    "principal" REAL NOT NULL,
    "interestRate" REAL NOT NULL,
    "tenureMonths" INTEGER NOT NULL,
    "emi" REAL NOT NULL,
    "startDate" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'active',
    "paidAmount" REAL NOT NULL DEFAULT 0,
    "outstandingAmount" REAL NOT NULL DEFAULT 0,
    "nextEmiDate" DATETIME,
    "nextEmiAmount" REAL,
    "repaymentProgressPercent" INTEGER NOT NULL DEFAULT 0,
    "disbursedAt" DATETIME,
    "disbursedById" TEXT,
    "closedAt" DATETIME,
    "nocIssued" BOOLEAN NOT NULL DEFAULT false,
    "nocCertificateNo" TEXT,
    "nocIssuedAt" DATETIME,
    "groupId" TEXT,
    "referredByPartnerId" TEXT,
    CONSTRAINT "Loan_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Loan_productId_fkey" FOREIGN KEY ("productId") REFERENCES "LoanProduct" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Loan_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "LoanApplication" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Loan_disbursedById_fkey" FOREIGN KEY ("disbursedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Loan_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Loan_referredByPartnerId_fkey" FOREIGN KEY ("referredByPartnerId") REFERENCES "DsaPartnerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Loan" ("applicationId", "closedAt", "customerId", "disbursedAt", "disbursedById", "emi", "groupId", "id", "interestRate", "nextEmiAmount", "nextEmiDate", "nocCertificateNo", "nocIssued", "nocIssuedAt", "outstandingAmount", "paidAmount", "principal", "productId", "repaymentProgressPercent", "startDate", "status", "tenureMonths") SELECT "applicationId", "closedAt", "customerId", "disbursedAt", "disbursedById", "emi", "groupId", "id", "interestRate", "nextEmiAmount", "nextEmiDate", "nocCertificateNo", "nocIssued", "nocIssuedAt", "outstandingAmount", "paidAmount", "principal", "productId", "repaymentProgressPercent", "startDate", "status", "tenureMonths" FROM "Loan";
DROP TABLE "Loan";
ALTER TABLE "new_Loan" RENAME TO "Loan";
CREATE UNIQUE INDEX "Loan_applicationId_key" ON "Loan"("applicationId");
CREATE TABLE "new_LoanApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "customerId" TEXT,
    "productId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT,
    "requestedAmount" REAL NOT NULL,
    "tenureMonths" INTEGER NOT NULL,
    "purpose" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "currentStage" TEXT NOT NULL DEFAULT 'submitted',
    "assignedOfficerId" TEXT,
    "recommendationStatus" TEXT,
    "recommendationReason" TEXT,
    "eligibilityChecked" BOOLEAN NOT NULL DEFAULT false,
    "eligibleAtAssessment" BOOLEAN,
    "estimatedMaxLoan" REAL,
    "foirPercent" INTEGER,
    "decisionById" TEXT,
    "decisionAt" DATETIME,
    "decisionReason" TEXT,
    "approvedAmount" REAL,
    "approvedTenureMonths" INTEGER,
    "approvedRate" REAL,
    "groupId" TEXT,
    "referredByPartnerId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LoanApplication_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LoanApplication_productId_fkey" FOREIGN KEY ("productId") REFERENCES "LoanProduct" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LoanApplication_assignedOfficerId_fkey" FOREIGN KEY ("assignedOfficerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LoanApplication_decisionById_fkey" FOREIGN KEY ("decisionById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LoanApplication_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LoanApplication_referredByPartnerId_fkey" FOREIGN KEY ("referredByPartnerId") REFERENCES "DsaPartnerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LoanApplication" ("approvedAmount", "approvedRate", "approvedTenureMonths", "assignedOfficerId", "createdAt", "currentStage", "customerId", "decisionAt", "decisionById", "decisionReason", "eligibilityChecked", "eligibleAtAssessment", "email", "estimatedMaxLoan", "foirPercent", "fullName", "groupId", "id", "mobile", "productId", "purpose", "recommendationReason", "recommendationStatus", "referenceCode", "requestedAmount", "status", "tenureMonths") SELECT "approvedAmount", "approvedRate", "approvedTenureMonths", "assignedOfficerId", "createdAt", "currentStage", "customerId", "decisionAt", "decisionById", "decisionReason", "eligibilityChecked", "eligibleAtAssessment", "email", "estimatedMaxLoan", "foirPercent", "fullName", "groupId", "id", "mobile", "productId", "purpose", "recommendationReason", "recommendationStatus", "referenceCode", "requestedAmount", "status", "tenureMonths" FROM "LoanApplication";
DROP TABLE "LoanApplication";
ALTER TABLE "new_LoanApplication" RENAME TO "LoanApplication";
CREATE UNIQUE INDEX "LoanApplication_referenceCode_key" ON "LoanApplication"("referenceCode");
CREATE TABLE "new_Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT,
    "partnerId" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Notification_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "DsaPartnerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Notification" ("createdAt", "customerId", "id", "message", "read", "title", "type") SELECT "createdAt", "customerId", "id", "message", "read", "title", "type" FROM "Notification";
DROP TABLE "Notification";
ALTER TABLE "new_Notification" RENAME TO "Notification";
CREATE TABLE "new_SupportTicket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticketCode" TEXT NOT NULL,
    "customerId" TEXT,
    "partnerId" TEXT,
    "subject" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SupportTicket_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SupportTicket_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "DsaPartnerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_SupportTicket" ("category", "createdAt", "customerId", "id", "priority", "status", "subject", "ticketCode") SELECT "category", "createdAt", "customerId", "id", "priority", "status", "subject", "ticketCode" FROM "SupportTicket";
DROP TABLE "SupportTicket";
ALTER TABLE "new_SupportTicket" RENAME TO "SupportTicket";
CREATE UNIQUE INDEX "SupportTicket_ticketCode_key" ON "SupportTicket"("ticketCode");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "DailyWorkReport_officerId_reportDate_key" ON "DailyWorkReport"("officerId", "reportDate");

-- CreateIndex
CREATE UNIQUE INDEX "Target_officerId_period_metric_key" ON "Target"("officerId", "period", "metric");

-- CreateIndex
CREATE UNIQUE INDEX "DsaPartnerProfile_userId_key" ON "DsaPartnerProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DsaPartnerProfile_referralCode_key" ON "DsaPartnerProfile"("referralCode");
