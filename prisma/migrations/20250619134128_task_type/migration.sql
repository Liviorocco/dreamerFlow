/*
  Warnings:

  - You are about to drop the column `taskDescription` on the `notification` table. All the data in the column will be lost.
  - You are about to drop the column `taskTitle` on the `notification` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `notification` DROP COLUMN `taskDescription`,
    DROP COLUMN `taskTitle`,
    ADD COLUMN `taskType` VARCHAR(191) NULL;
