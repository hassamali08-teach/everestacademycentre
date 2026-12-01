-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN "payToken" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN "gatewayRef" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_payToken_key" ON "Invoice"("payToken");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_gatewayRef_key" ON "Payment"("gatewayRef");
