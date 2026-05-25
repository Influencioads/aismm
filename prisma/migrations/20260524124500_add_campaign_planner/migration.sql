CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "userId" TEXT,
    "title" TEXT NOT NULL,
    "originalPrompt" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "tone" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "totalCreatives" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "totalCostUsd" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "strategyPlan" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CampaignCreative" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "creativeGenerationId" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "calendarDate" TIMESTAMP(3) NOT NULL,
    "offerBucket" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "dimension" TEXT NOT NULL,
    "funnelStage" TEXT NOT NULL,
    "hookAngle" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "subheadline" TEXT,
    "cta" TEXT,
    "offer" TEXT,
    "caption" TEXT,
    "primaryText" TEXT,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignCreative_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Campaign_clientId_createdAt_idx" ON "Campaign"("clientId", "createdAt");
CREATE INDEX "Campaign_status_createdAt_idx" ON "Campaign"("status", "createdAt");
CREATE UNIQUE INDEX "CampaignCreative_creativeGenerationId_key" ON "CampaignCreative"("creativeGenerationId");
CREATE INDEX "CampaignCreative_campaignId_sortOrder_idx" ON "CampaignCreative"("campaignId", "sortOrder");
CREATE INDEX "CampaignCreative_status_calendarDate_idx" ON "CampaignCreative"("status", "calendarDate");

ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CampaignCreative" ADD CONSTRAINT "CampaignCreative_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignCreative" ADD CONSTRAINT "CampaignCreative_creativeGenerationId_fkey" FOREIGN KEY ("creativeGenerationId") REFERENCES "CreativeGeneration"("id") ON DELETE SET NULL ON UPDATE CASCADE;
