ALTER TABLE "CreativeGeneration" ADD COLUMN "creativeBrief" JSONB;
ALTER TABLE "CreativeGeneration" ADD COLUMN "sourceAssetIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
