CREATE TYPE "IdeationCategory" AS ENUM ('LOCATION', 'PHONE', 'ORGANIC_POSTING', 'CLAIMS', 'LANGUAGE', 'CTA', 'LOCAL_AREA', 'DISCLAIMER', 'OTHER');
CREATE TYPE "RuleAppliesTo" AS ENUM ('ORGANIC', 'AD', 'BOTH');

CREATE TABLE "ClientIdeationRule" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "category" "IdeationCategory" NOT NULL DEFAULT 'OTHER',
    "instruction" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "appliesTo" "RuleAppliesTo" NOT NULL DEFAULT 'BOTH',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientIdeationRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CreativeLearningAsset" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "industry" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'uploaded',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreativeLearningAsset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CreativeLearningInsight" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "analysis" JSONB NOT NULL,
    "visualRules" TEXT[],
    "promptRules" TEXT[],
    "mistakes" TEXT[],
    "confidence" DECIMAL(4,2) NOT NULL DEFAULT 0.70,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreativeLearningInsight_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PlatformCreativeRule" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformCreativeRule_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClientIdeationRule_clientId_active_idx" ON "ClientIdeationRule"("clientId", "active");
CREATE INDEX "ClientIdeationRule_category_appliesTo_idx" ON "ClientIdeationRule"("category", "appliesTo");
CREATE INDEX "CreativeLearningInsight_assetId_createdAt_idx" ON "CreativeLearningInsight"("assetId", "createdAt");
CREATE INDEX "PlatformCreativeRule_platform_purpose_active_idx" ON "PlatformCreativeRule"("platform", "purpose", "active");

ALTER TABLE "ClientIdeationRule" ADD CONSTRAINT "ClientIdeationRule_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CreativeLearningInsight" ADD CONSTRAINT "CreativeLearningInsight_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "CreativeLearningAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
