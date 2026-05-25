-- Add AI SMM agent client readiness and monthly run tracking.
ALTER TABLE "Client" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

-- Backfill missing carousel table history for databases that were previously updated
-- outside Prisma migrations. IF NOT EXISTS keeps this safe for existing local data.
CREATE TABLE IF NOT EXISTS "CarouselBatch" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "userId" TEXT,
  "topic" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "slideCount" INTEGER NOT NULL,
  "contentType" TEXT NOT NULL,
  "toneStyle" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'generating',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "CarouselBatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CarouselSlide" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "slideTitle" TEXT NOT NULL,
  "mainCopy" TEXT NOT NULL,
  "designInstructions" TEXT NOT NULL,
  "visualComposition" TEXT NOT NULL,
  "typographyDirection" TEXT NOT NULL,
  "colorUsage" TEXT NOT NULL,
  "iconSuggestions" TEXT NOT NULL,
  "imagePrompt" TEXT NOT NULL,
  "transitionIdea" TEXT NOT NULL,
  "imageUrl" TEXT,
  "imagePath" TEXT,
  "status" TEXT NOT NULL DEFAULT 'planned',
  "errorMessage" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "CarouselSlide_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CarouselBatch_clientId_createdAt_idx" ON "CarouselBatch"("clientId", "createdAt");
CREATE INDEX IF NOT EXISTS "CarouselBatch_status_createdAt_idx" ON "CarouselBatch"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CarouselSlide_batchId_sortOrder_idx" ON "CarouselSlide"("batchId", "sortOrder");
CREATE INDEX IF NOT EXISTS "CarouselSlide_status_createdAt_idx" ON "CarouselSlide"("status", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CarouselBatch_clientId_fkey'
  ) THEN
    ALTER TABLE "CarouselBatch"
      ADD CONSTRAINT "CarouselBatch_clientId_fkey"
      FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CarouselBatch_userId_fkey'
  ) THEN
    ALTER TABLE "CarouselBatch"
      ADD CONSTRAINT "CarouselBatch_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CarouselSlide_batchId_fkey'
  ) THEN
    ALTER TABLE "CarouselSlide"
      ADD CONSTRAINT "CarouselSlide_batchId_fkey"
      FOREIGN KEY ("batchId") REFERENCES "CarouselBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "CampaignCreative"
  ADD COLUMN "assetFormat" TEXT NOT NULL DEFAULT 'single_image',
  ADD COLUMN "carouselSlideCount" INTEGER,
  ADD COLUMN "carouselPlan" JSONB,
  ADD COLUMN "carouselBatchId" TEXT;

ALTER TABLE "CarouselSlide"
  ADD COLUMN "costUsd" DECIMAL(10,4) NOT NULL DEFAULT 0;

CREATE TABLE "AiSmmClientSetting" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "monthlyQuantity" INTEGER NOT NULL DEFAULT 30,
  "platforms" TEXT[] DEFAULT ARRAY['Instagram', 'Facebook']::TEXT[],
  "dimensions" TEXT[] DEFAULT ARRAY['4:5', '1:1']::TEXT[],
  "carouselSlideCount" INTEGER NOT NULL DEFAULT 5,
  "standingOrganicBrief" TEXT,
  "engagementLeadGoal" TEXT NOT NULL DEFAULT 'Community growth, trust, engagement, and soft leads',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AiSmmClientSetting_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AiSmmAgentRun" (
  "id" TEXT NOT NULL,
  "contentMonth" TEXT NOT NULL,
  "scheduledFor" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'drafting',
  "createdByUserId" TEXT,
  "approvedByUserId" TEXT,
  "approvedAt" TIMESTAMP(3),
  "generationStartedAt" TIMESTAMP(3),
  "generationFinishedAt" TIMESTAMP(3),
  "totalCostUsd" DECIMAL(10,4) NOT NULL DEFAULT 0,
  "workflowMeta" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AiSmmAgentRun_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AiSmmRunClient" (
  "id" TEXT NOT NULL,
  "runId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "campaignId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'planned',
  "skippedReason" TEXT,
  "settingsSnapshot" JSONB,
  "singleImageCount" INTEGER NOT NULL DEFAULT 0,
  "carouselCount" INTEGER NOT NULL DEFAULT 0,
  "carouselSlideCount" INTEGER NOT NULL DEFAULT 5,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AiSmmRunClient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampaignCreative_carouselBatchId_key" ON "CampaignCreative"("carouselBatchId");
CREATE UNIQUE INDEX "AiSmmClientSetting_clientId_key" ON "AiSmmClientSetting"("clientId");
CREATE UNIQUE INDEX "AiSmmAgentRun_contentMonth_key" ON "AiSmmAgentRun"("contentMonth");
CREATE INDEX "AiSmmAgentRun_status_createdAt_idx" ON "AiSmmAgentRun"("status", "createdAt");
CREATE UNIQUE INDEX "AiSmmRunClient_campaignId_key" ON "AiSmmRunClient"("campaignId");
CREATE UNIQUE INDEX "AiSmmRunClient_runId_clientId_key" ON "AiSmmRunClient"("runId", "clientId");
CREATE INDEX "AiSmmRunClient_status_createdAt_idx" ON "AiSmmRunClient"("status", "createdAt");

ALTER TABLE "CampaignCreative"
  ADD CONSTRAINT "CampaignCreative_carouselBatchId_fkey"
  FOREIGN KEY ("carouselBatchId") REFERENCES "CarouselBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AiSmmClientSetting"
  ADD CONSTRAINT "AiSmmClientSetting_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AiSmmAgentRun"
  ADD CONSTRAINT "AiSmmAgentRun_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AiSmmAgentRun"
  ADD CONSTRAINT "AiSmmAgentRun_approvedByUserId_fkey"
  FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AiSmmRunClient"
  ADD CONSTRAINT "AiSmmRunClient_runId_fkey"
  FOREIGN KEY ("runId") REFERENCES "AiSmmAgentRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AiSmmRunClient"
  ADD CONSTRAINT "AiSmmRunClient_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AiSmmRunClient"
  ADD CONSTRAINT "AiSmmRunClient_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
