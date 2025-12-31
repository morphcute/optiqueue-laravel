-- CreateTable
CREATE TABLE `users` (
    `UserID` INTEGER NOT NULL AUTO_INCREMENT,
    `Name` VARCHAR(50) NOT NULL,
    `Username` VARCHAR(20) NOT NULL,
    `Password` LONGTEXT NOT NULL,
    `Email` VARCHAR(50) NOT NULL,
    `Role` VARCHAR(20) NOT NULL,
    `AssignedCounterID` INTEGER NOT NULL,
    `status` VARCHAR(11) NOT NULL DEFAULT 'Active',
    `LoggedIn` VARCHAR(10) NOT NULL DEFAULT 'No',
    `reset_token` VARCHAR(255) NULL,
    `student_id` VARCHAR(50) NULL,
    `total_queues_created` INTEGER NOT NULL DEFAULT 0,
    `total_no_shows` INTEGER NOT NULL DEFAULT 0,
    `total_canceled` INTEGER NOT NULL DEFAULT 0,
    `is_suspended` BOOLEAN NOT NULL DEFAULT false,
    `suspended_until` DATETIME(3) NULL,
    `suspension_reason` TEXT NULL,
    `queue_credits` INTEGER NOT NULL DEFAULT 10,

    UNIQUE INDEX `users_student_id_key`(`student_id`),
    PRIMARY KEY (`UserID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customers` (
    `CustomerID` INTEGER NOT NULL AUTO_INCREMENT,
    `PhoneNumber` VARCHAR(15) NOT NULL,

    PRIMARY KEY (`CustomerID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `department` (
    `departmentId` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(50) NOT NULL,
    `datecreated` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` VARCHAR(11) NOT NULL,

    PRIMARY KEY (`departmentId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `services` (
    `ServiceID` INTEGER NOT NULL AUTO_INCREMENT,
    `departmentId` INTEGER NOT NULL,
    `Name` VARCHAR(100) NOT NULL,
    `DefaultNumber` INTEGER NOT NULL DEFAULT 0,
    `Prefix` VARCHAR(3) NOT NULL,
    `status` VARCHAR(11) NOT NULL DEFAULT 'Active',
    `Instructions` TEXT NULL,
    `datecreated` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `services_departmentId_idx`(`departmentId`),
    PRIMARY KEY (`ServiceID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `counters` (
    `CountersID` INTEGER NOT NULL AUTO_INCREMENT,
    `Name` VARCHAR(50) NOT NULL,
    `AssignedService` INTEGER NOT NULL,
    `AssignedService1` INTEGER NOT NULL,
    `AssignedService2` INTEGER NOT NULL,
    `AssignedService3` INTEGER NOT NULL,
    `AssignedService4` INTEGER NOT NULL,
    `status` VARCHAR(11) NOT NULL DEFAULT 'Active',

    INDEX `counters_AssignedService_idx`(`AssignedService`),
    PRIMARY KEY (`CountersID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `queues` (
    `QueueID` INTEGER NOT NULL AUTO_INCREMENT,
    `ServiceID` INTEGER NOT NULL,
    `TransferredServiceID` INTEGER NOT NULL,
    `CustomerID` INTEGER NOT NULL,
    `TicketNumber` VARCHAR(11) NOT NULL,
    `Called` INTEGER NOT NULL DEFAULT 0,
    `PreferredPrefix` VARCHAR(25) NOT NULL,
    `TransferredTicket` INTEGER NOT NULL,
    `DefaultNumber` INTEGER NOT NULL,
    `Missed` INTEGER NOT NULL DEFAULT 0,
    `CreatedDateTime` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `token` VARCHAR(255) NOT NULL,
    `user_id` INTEGER NULL,
    `created_from` VARCHAR(20) NULL DEFAULT 'station',
    `was_no_show` BOOLEAN NOT NULL DEFAULT false,
    `canceled_by_user` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `queues_token_key`(`token`),
    INDEX `queues_ServiceID_idx`(`ServiceID`),
    INDEX `queues_TransferredServiceID_idx`(`TransferredServiceID`),
    INDEX `queues_CustomerID_idx`(`CustomerID`),
    PRIMARY KEY (`QueueID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `calls` (
    `CallID` INTEGER NOT NULL AUTO_INCREMENT,
    `QueueID` INTEGER NOT NULL,
    `CountersID` INTEGER NOT NULL,
    `UsersID` INTEGER NOT NULL,
    `CalledDateTime` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `AnnouncedDateTime` DATETIME(0) NULL,

    INDEX `calls_QueueID_idx`(`QueueID`),
    INDEX `calls_CountersID_idx`(`CountersID`),
    INDEX `calls_UsersID_idx`(`UsersID`),
    PRIMARY KEY (`CallID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qr_scans` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `token` VARCHAR(255) NOT NULL,
    `scanned` BOOLEAN NOT NULL DEFAULT false,
    `scanned_at` DATETIME(3) NULL,

    UNIQUE INDEX `qr_scans_token_key`(`token`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notice` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `note` TEXT NULL,
    `date` DATE NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `videos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `url` VARCHAR(255) NOT NULL,
    `isLoop` BOOLEAN NOT NULL DEFAULT false,
    `isSelected` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `abuse_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `queue_id` INTEGER NULL,
    `abuse_type` VARCHAR(50) NOT NULL,
    `details` TEXT NULL,
    `auto_detected` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `abuse_logs_user_id_idx`(`user_id`),
    INDEX `abuse_logs_abuse_type_idx`(`abuse_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `session_token` VARCHAR(255) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sessions_session_token_key`(`session_token`),
    INDEX `sessions_session_token_idx`(`session_token`),
    INDEX `sessions_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `services` ADD CONSTRAINT `services_departmentId_fkey` FOREIGN KEY (`departmentId`) REFERENCES `department`(`departmentId`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `counters` ADD CONSTRAINT `counters_AssignedService_fkey` FOREIGN KEY (`AssignedService`) REFERENCES `services`(`ServiceID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `queues` ADD CONSTRAINT `queues_ServiceID_fkey` FOREIGN KEY (`ServiceID`) REFERENCES `services`(`ServiceID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `queues` ADD CONSTRAINT `queues_TransferredServiceID_fkey` FOREIGN KEY (`TransferredServiceID`) REFERENCES `services`(`ServiceID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `queues` ADD CONSTRAINT `queues_CustomerID_fkey` FOREIGN KEY (`CustomerID`) REFERENCES `customers`(`CustomerID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `calls` ADD CONSTRAINT `calls_QueueID_fkey` FOREIGN KEY (`QueueID`) REFERENCES `queues`(`QueueID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `calls` ADD CONSTRAINT `calls_CountersID_fkey` FOREIGN KEY (`CountersID`) REFERENCES `counters`(`CountersID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `calls` ADD CONSTRAINT `calls_UsersID_fkey` FOREIGN KEY (`UsersID`) REFERENCES `users`(`UserID`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `abuse_logs` ADD CONSTRAINT `abuse_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`UserID`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `abuse_logs` ADD CONSTRAINT `abuse_logs_queue_id_fkey` FOREIGN KEY (`queue_id`) REFERENCES `queues`(`QueueID`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`UserID`) ON DELETE CASCADE ON UPDATE CASCADE;
