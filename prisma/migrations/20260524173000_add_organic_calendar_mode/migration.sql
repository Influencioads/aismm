ALTER TABLE "Campaign" ADD COLUMN "calendarMode" TEXT NOT NULL DEFAULT 'campaign';

ALTER TABLE "CampaignCreative" ADD COLUMN "organicMeta" JSONB;

CREATE INDEX "Campaign_calendarMode_createdAt_idx" ON "Campaign"("calendarMode", "createdAt");
