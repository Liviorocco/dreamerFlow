/*
  Warnings:

  - You are about to drop the column `taskType` on the `notification` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `notification` DROP COLUMN `taskType`,
    ADD COLUMN `taskCategory` VARCHAR(191) NULL;
