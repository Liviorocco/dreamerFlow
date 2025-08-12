-- AlterTable
ALTER TABLE `tasks` ADD COLUMN `notif_delay` INTEGER NULL,
    ADD COLUMN `notif_delay_unit` VARCHAR(191) NULL;
