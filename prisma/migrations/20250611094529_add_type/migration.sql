/*
  Warnings:

  - You are about to drop the column `due_date` on the `tasks` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `tasks` DROP COLUMN `due_date`,
    ADD COLUMN `daily_end_time` DATETIME(3) NULL,
    ADD COLUMN `daily_start_time` DATETIME(3) NULL,
    ADD COLUMN `monthly_weeks` JSON NULL,
    ADD COLUMN `type` ENUM('TODO', 'GOAL', 'WISH') NOT NULL DEFAULT 'TODO',
    ADD COLUMN `weekly_days` JSON NULL,
    ADD COLUMN `yearly_months` JSON NULL;
