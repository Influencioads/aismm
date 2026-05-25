-- CreateTable
CREATE TABLE "GoogleDisplayBatch" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "userId" TEXT,
    "title" TEXT NOT NULL,
    "brief" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "offer" TEXT,
    "landingPageUrl" TEXT,
    "tone" TEXT NOT NULL,
    "complianceNotes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'generating',
    "strategy" JSONB,
    "responsiveAssets" JSONB,
    "totalCostUsd" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "GoogleDisplayBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoogleDisplayCreative" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "format" TEXT NOT NULL DEFAULT 'PNG',
    "angle" TEXT NOT NULL,
    "psychology" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "subheadline" TEXT,
    "description" TEXT NOT NULL,
    "cta" TEXT NOT NULL,
    "supportingCopy" TEXT,
    "microCopy" TEXT,
    "visualDirection" TEXT NOT NULL,
    "imagePrompt" TEXT NOT NULL,
    "audienceIntent" TEXT NOT NULL,
    "funnelStage" TEXT NOT NULL,
    "emotionalTrigger" TEXT NOT NULL,
    "conversionReasoning" TEXT NOT NULL,
    "imageUrl" TEXT,
    "imagePath" TEXT,
    "sourceAssetIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "costUsd" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GoogleDisplayCreative_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GoogleDisplayBatch_clientId_createdAt_idx" ON "GoogleDisplayBatch"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "GoogleDisplayBatch_status_createdAt_idx" ON "GoogleDisplayBatch"("status", "createdAt");

-- CreateIndex
CREATE INDEX "GoogleDisplayCreative_batchId_sortOrder_idx" ON "GoogleDisplayCreative"("batchId", "sortOrder");

-- CreateIndex
CREATE INDEX "GoogleDisplayCreative_status_createdAt_idx" ON "GoogleDisplayCreative"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "GoogleDisplayBatch" ADD CONSTRAINT "GoogleDisplayBatch_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoogleDisplayBatch" ADD CONSTRAINT "GoogleDisplayBatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoogleDisplayCreative" ADD CONSTRAINT "GoogleDisplayCreative_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "GoogleDisplayBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
