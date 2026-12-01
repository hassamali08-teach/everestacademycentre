-- CreateTable
CREATE TABLE "PaymentSetting" (
    "schoolId" INTEGER NOT NULL,
    "stripeEnabled" BOOLEAN NOT NULL DEFAULT false,
    "stripeSecretEnc" TEXT,
    "stripeSecretHint" TEXT,
    "stripeWebhookEnc" TEXT,
    "stripeWebhookHint" TEXT,
    "paypalEnabled" BOOLEAN NOT NULL DEFAULT false,
    "paypalEnv" TEXT NOT NULL DEFAULT 'sandbox',
    "paypalClientId" TEXT,
    "paypalSecretEnc" TEXT,
    "paypalSecretHint" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "PaymentSetting_pkey" PRIMARY KEY ("schoolId")
);

-- AddForeignKey
ALTER TABLE "PaymentSetting" ADD CONSTRAINT "PaymentSetting_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
