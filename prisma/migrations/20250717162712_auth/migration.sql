-- AlterTable
ALTER TABLE `users` ADD COLUMN `email_verification_token` VARCHAR(191) NULL,
    ADD COLUMN `is_email_verified` BOOLEAN NOT NULL DEFAULT false;
