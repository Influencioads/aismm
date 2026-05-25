-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'EMPLOYEE');

-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('LOGO', 'REFERENCE', 'GENERATED');

-- CreateEnum
CREATE TYPE "CreativePurpose" AS ENUM ('META_AD', 'INSTAGRAM_POST', 'FACEBOOK_POST', 'STORY_CREATIVE', 'REAL_ESTATE_AD', 'HEALTHCARE_AD', 'FESTIVAL_POST', 'OFFER_CREATIVE');

-- CreateEnum
CREATE TYPE "CreativeTone" AS ENUM ('PREMIUM', 'LUXURY', 'EMOTIONAL', 'MINIMAL', 'HIGH_CTR', 'CORPORATE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'EMPLOYEE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "logoUrl" TEXT,
    "brandColors" TEXT[],
    "fonts" TEXT[],
    "guidelinesText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandAsset" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "type" "AssetType" NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreativeGeneration" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "userId" TEXT,
    "purpose" "CreativePurpose" NOT NULL,
    "dimension" TEXT NOT NULL,
    "tone" "CreativeTone" NOT NULL,
    "headline" TEXT NOT NULL,
    "subheadline" TEXT,
    "cta" TEXT,
    "offer" TEXT,
    "extraInstructions" TEXT,
    "prompt" TEXT NOT NULL,
    "imageUrl" TEXT,
    "imagePath" TEXT,
    "costUsd" DECIMAL(10,4) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreativeGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Client_name_key" ON "Client"("name");

-- CreateIndex
CREATE INDEX "CreativeGeneration_clientId_createdAt_idx" ON "CreativeGeneration"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "CreativeGeneration_purpose_createdAt_idx" ON "CreativeGeneration"("purpose", "createdAt");

-- AddForeignKey
ALTER TABLE "BrandAsset" ADD CONSTRAINT "BrandAsset_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreativeGeneration" ADD CONSTRAINT "CreativeGeneration_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreativeGeneration" ADD CONSTRAINT "CreativeGeneration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
