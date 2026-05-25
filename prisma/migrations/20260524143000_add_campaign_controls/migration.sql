ALTER TABLE "Campaign"
ADD COLUMN "controlStatus" TEXT NOT NULL DEFAULT 'idle',
ADD COLUMN "pausedAt" TIMESTAMP(3),
ADD COLUMN "stoppedAt" TIMESTAMP(3),
ADD COLUMN "generationStartedAt" TIMESTAMP(3),
ADD COLUMN "generationFinishedAt" TIMESTAMP(3);

ALTER TABLE "CampaignCreative"
ADD COLUMN "treatmentName" TEXT,
ADD COLUMN "priceText" TEXT,
ADD COLUMN "originalPriceText" TEXT,
ADD COLUMN "discountText" TEXT,
ADD COLUMN "visualDirection" TEXT;
