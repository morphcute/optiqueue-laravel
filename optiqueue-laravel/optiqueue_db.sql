-- MySQL dump 10.13  Distrib 8.4.8, for Linux (x86_64)
--
-- Host: localhost    Database: optiqueue_db
-- ------------------------------------------------------
-- Server version	8.4.8

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `abuse_logs`
--

DROP TABLE IF EXISTS `abuse_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `abuse_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `queue_id` bigint unsigned DEFAULT NULL,
  `abuse_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` text COLLATE utf8mb4_unicode_ci,
  `auto_detected` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `abuse_logs_queue_id_foreign` (`queue_id`),
  KEY `abuse_logs_user_id_index` (`user_id`),
  KEY `abuse_logs_abuse_type_index` (`abuse_type`),
  CONSTRAINT `abuse_logs_queue_id_foreign` FOREIGN KEY (`queue_id`) REFERENCES `queues` (`id`) ON DELETE SET NULL,
  CONSTRAINT `abuse_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `abuse_logs`
--

LOCK TABLES `abuse_logs` WRITE;
/*!40000 ALTER TABLE `abuse_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `abuse_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` int NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` int NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `call_logs`
--

DROP TABLE IF EXISTS `call_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `conversation_id` bigint unsigned NOT NULL,
  `caller_id` bigint unsigned NOT NULL,
  `caller_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'calling',
  `duration` int unsigned DEFAULT NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `answered_at` timestamp NULL DEFAULT NULL,
  `answered_by` bigint unsigned DEFAULT NULL,
  `ended_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `call_logs_room_name_unique` (`room_name`),
  KEY `call_logs_conversation_id_index` (`conversation_id`),
  KEY `call_logs_caller_id_index` (`caller_id`),
  KEY `call_logs_answered_by_index` (`answered_by`),
  KEY `call_logs_room_name_index` (`room_name`),
  KEY `call_logs_status_index` (`status`),
  CONSTRAINT `call_logs_answered_by_foreign` FOREIGN KEY (`answered_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `call_logs_caller_id_foreign` FOREIGN KEY (`caller_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `call_logs_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `chat_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `call_logs`
--

LOCK TABLES `call_logs` WRITE;
/*!40000 ALTER TABLE `call_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `call_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `calls`
--

DROP TABLE IF EXISTS `calls`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `calls` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `queue_id` bigint unsigned NOT NULL,
  `counter_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `called_datetime` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `announced_datetime` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `calls_queue_id_index` (`queue_id`),
  KEY `calls_counter_id_index` (`counter_id`),
  KEY `calls_user_id_index` (`user_id`),
  CONSTRAINT `calls_counter_id_foreign` FOREIGN KEY (`counter_id`) REFERENCES `counters` (`id`),
  CONSTRAINT `calls_queue_id_foreign` FOREIGN KEY (`queue_id`) REFERENCES `queues` (`id`),
  CONSTRAINT `calls_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `calls`
--

LOCK TABLES `calls` WRITE;
/*!40000 ALTER TABLE `calls` DISABLE KEYS */;
INSERT INTO `calls` VALUES (1,1,1,1,'2026-02-10 08:18:36','2026-02-10 08:18:38'),(2,2,1,1,'2026-02-10 08:23:05','2026-02-10 08:23:08'),(3,3,1,1,'2026-02-10 08:23:25','2026-02-10 08:23:27'),(4,4,1,1,'2026-02-10 08:24:01','2026-02-10 08:24:03'),(5,4,1,1,'2026-02-10 08:24:29','2026-02-10 08:24:31'),(6,4,1,1,'2026-02-10 08:24:45','2026-02-10 08:24:46'),(7,5,1,1,'2026-02-10 10:30:38','2026-02-10 10:30:41'),(8,5,1,1,'2026-02-10 10:30:50','2026-02-10 10:30:50'),(9,5,1,1,'2026-02-10 10:30:57','2026-02-10 10:31:00'),(10,8,1,1,'2026-02-10 10:31:00','2026-02-10 10:31:02'),(11,6,1,1,'2026-02-10 10:33:49','2026-02-10 10:33:50'),(12,6,1,1,'2026-02-10 10:33:55','2026-02-10 10:33:56'),(13,6,1,1,'2026-02-10 10:33:59','2026-02-10 10:33:59'),(14,6,1,1,'2026-02-10 10:34:00','2026-02-10 10:34:01'),(15,7,1,1,'2026-02-10 10:34:03','2026-02-10 10:34:04'),(16,7,1,1,'2026-02-10 10:34:23','2026-02-10 10:34:24'),(17,7,1,1,'2026-02-10 10:34:29','2026-02-10 10:34:30'),(18,7,1,1,'2026-02-10 10:34:31','2026-02-10 10:34:32'),(19,9,1,1,'2026-02-10 10:34:35','2026-02-10 10:34:35'),(20,10,1,1,'2026-02-10 10:34:53','2026-02-10 10:34:54'),(21,11,1,1,'2026-02-10 10:47:24','2026-02-10 10:47:25'),(22,11,1,1,'2026-02-10 10:47:34','2026-02-10 10:47:36');
/*!40000 ALTER TABLE `calls` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chat_conversations`
--

DROP TABLE IF EXISTS `chat_conversations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chat_conversations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `student_id` bigint unsigned NOT NULL,
  `service_id` bigint unsigned NOT NULL,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `priority` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'normal',
  `last_message_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `chat_conversations_student_id_index` (`student_id`),
  KEY `chat_conversations_service_id_index` (`service_id`),
  KEY `chat_conversations_status_index` (`status`),
  CONSTRAINT `chat_conversations_service_id_foreign` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chat_conversations_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chat_conversations`
--

LOCK TABLES `chat_conversations` WRITE;
/*!40000 ALTER TABLE `chat_conversations` DISABLE KEYS */;
/*!40000 ALTER TABLE `chat_conversations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chat_messages`
--

DROP TABLE IF EXISTS `chat_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chat_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `conversation_id` bigint unsigned NOT NULL,
  `sender_id` bigint unsigned NOT NULL,
  `sender_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `read_at` timestamp NULL DEFAULT NULL,
  `attachments` json DEFAULT NULL,
  `reactions` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `chat_messages_conversation_id_index` (`conversation_id`),
  KEY `chat_messages_sender_id_index` (`sender_id`),
  KEY `chat_messages_is_read_index` (`is_read`),
  KEY `chat_messages_conversation_id_is_read_index` (`conversation_id`,`is_read`),
  KEY `chat_messages_created_at_index` (`created_at`),
  CONSTRAINT `chat_messages_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `chat_conversations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chat_messages_sender_id_foreign` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chat_messages`
--

LOCK TABLES `chat_messages` WRITE;
/*!40000 ALTER TABLE `chat_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `chat_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chat_participants`
--

DROP TABLE IF EXISTS `chat_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chat_participants` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `conversation_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `counter_id` bigint unsigned NOT NULL,
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_read_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `chat_participants_conversation_id_user_id_unique` (`conversation_id`,`user_id`),
  KEY `chat_participants_counter_id_foreign` (`counter_id`),
  KEY `chat_participants_conversation_id_index` (`conversation_id`),
  KEY `chat_participants_user_id_index` (`user_id`),
  CONSTRAINT `chat_participants_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `chat_conversations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chat_participants_counter_id_foreign` FOREIGN KEY (`counter_id`) REFERENCES `counters` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chat_participants_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chat_participants`
--

LOCK TABLES `chat_participants` WRITE;
/*!40000 ALTER TABLE `chat_participants` DISABLE KEYS */;
/*!40000 ALTER TABLE `chat_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `counters`
--

DROP TABLE IF EXISTS `counters`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `counters` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `assigned_service_id` bigint unsigned DEFAULT NULL,
  `assigned_service1_id` bigint unsigned DEFAULT NULL,
  `assigned_service2_id` bigint unsigned DEFAULT NULL,
  `assigned_service3_id` bigint unsigned DEFAULT NULL,
  `assigned_service4_id` bigint unsigned DEFAULT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Active',
  `is_on_break` tinyint(1) NOT NULL DEFAULT '0',
  `break_start_time` timestamp NULL DEFAULT NULL,
  `break_end_time` timestamp NULL DEFAULT NULL,
  `break_reason` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`),
  KEY `counters_assigned_service_id_foreign` (`assigned_service_id`),
  KEY `counters_assigned_service1_id_foreign` (`assigned_service1_id`),
  KEY `counters_assigned_service2_id_foreign` (`assigned_service2_id`),
  KEY `counters_assigned_service3_id_foreign` (`assigned_service3_id`),
  KEY `counters_assigned_service4_id_foreign` (`assigned_service4_id`),
  CONSTRAINT `counters_assigned_service1_id_foreign` FOREIGN KEY (`assigned_service1_id`) REFERENCES `services` (`id`),
  CONSTRAINT `counters_assigned_service2_id_foreign` FOREIGN KEY (`assigned_service2_id`) REFERENCES `services` (`id`),
  CONSTRAINT `counters_assigned_service3_id_foreign` FOREIGN KEY (`assigned_service3_id`) REFERENCES `services` (`id`),
  CONSTRAINT `counters_assigned_service4_id_foreign` FOREIGN KEY (`assigned_service4_id`) REFERENCES `services` (`id`),
  CONSTRAINT `counters_assigned_service_id_foreign` FOREIGN KEY (`assigned_service_id`) REFERENCES `services` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `counters`
--

LOCK TABLES `counters` WRITE;
/*!40000 ALTER TABLE `counters` DISABLE KEYS */;
INSERT INTO `counters` VALUES (1,'Counter 1',2,1,NULL,NULL,NULL,'Active',0,'2026-02-10 10:41:38','2026-02-10 10:47:18',NULL),(2,'Counter 2',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL),(3,'Counter 3',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL),(4,'Counter 4',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL),(5,'Counter 5',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL),(6,'Counter 6',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL),(7,'Counter 7',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL),(8,'Counter 8',2,NULL,NULL,NULL,NULL,'Active',0,NULL,NULL,NULL);
/*!40000 ALTER TABLE `counters` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `phone_number` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,'WALK-IN'),(2,'WALK-IN'),(3,'WALK-IN'),(4,'WALK-IN'),(5,'WALK-IN'),(6,'WALK-IN'),(7,'WALK-IN'),(8,'WALK-IN'),(9,'WALK-IN'),(10,'WALK-IN'),(11,'WALK-IN'),(12,'WALK-IN'),(13,'WALK-IN'),(14,'WALK-IN'),(15,'WALK-IN'),(16,'WALK-IN');
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Active',
  `datecreated` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `departments_name_index` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` VALUES (1,'REGISTRAR','Active','2026-02-10 06:50:29'),(2,'CASHIER','Active','2026-02-10 06:50:40'),(3,'ACCOUNTING','Active','2026-02-10 06:50:50');
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `failed_jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `queue` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `issued_licenses`
--

DROP TABLE IF EXISTS `issued_licenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `issued_licenses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `plan_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'TRIAL',
  `days_valid` int NOT NULL DEFAULT '30',
  `is_redeemed` tinyint(1) NOT NULL DEFAULT '0',
  `redeemed_at` timestamp NULL DEFAULT NULL,
  `redeemed_by` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `issued_licenses_key_unique` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `issued_licenses`
--

LOCK TABLES `issued_licenses` WRITE;
/*!40000 ALTER TABLE `issued_licenses` DISABLE KEYS */;
/*!40000 ALTER TABLE `issued_licenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_jobs` int NOT NULL,
  `pending_jobs` int NOT NULL,
  `failed_jobs` int NOT NULL,
  `failed_job_ids` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `options` mediumtext COLLATE utf8mb4_unicode_ci,
  `cancelled_at` int DEFAULT NULL,
  `created_at` int NOT NULL,
  `finished_at` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempts` tinyint unsigned NOT NULL,
  `reserved_at` int unsigned DEFAULT NULL,
  `available_at` int unsigned NOT NULL,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `licenses`
--

DROP TABLE IF EXISTS `licenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `licenses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `plan_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'TRIAL',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `activated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `licenses_key_unique` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `licenses`
--

LOCK TABLES `licenses` WRITE;
/*!40000 ALTER TABLE `licenses` DISABLE KEYS */;
/*!40000 ALTER TABLE `licenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `login_settings`
--

DROP TABLE IF EXISTS `login_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `login_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `settings` json DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `login_settings`
--

LOCK TABLES `login_settings` WRITE;
/*!40000 ALTER TABLE `login_settings` DISABLE KEYS */;
INSERT INTO `login_settings` VALUES (1,'{\"appName\": \"OptiQueue\", \"logoUrl\": \"https://res.cloudinary.com/dv1r9qb6p/image/upload/v1770720325/login-settings/nhtxbjflepc7naaa8m4k.png\", \"termsUrl\": \"/terms-of-service\", \"bannerUrl\": \"https://res.cloudinary.com/dv1r9qb6p/image/upload/v1770720347/login-settings/prviluhmd5ajx0twvpdp.png\", \"ticketUrl\": \"/ticket\", \"faviconUrl\": \"https://res.cloudinary.com/dv1r9qb6p/image/upload/v1770720355/login-settings/vwqvfmka0psddwlktiwx.ico\", \"loginTitle\": \"Welcome\", \"privacyUrl\": \"/privacy-policy\", \"accentColor\": \"#22c55e\", \"description\": \"Sign in to manage queues, counters, and analytics.\", \"isPublished\": true, \"publishedAt\": \"2026-02-10T11:26:03.131Z\", \"videoVolume\": 1, \"feature1Desc\": \"Monitor queue progress and wait times instantly across all services.\", \"feature1Icon\": \"clock\", \"feature2Desc\": \"Efficiently register, call, transfer, and end service across counters.\", \"feature2Icon\": \"clipboard\", \"feature3Desc\": \"Track peak hours, average wait times, and service efficiency metrics.\", \"feature3Icon\": \"chart\", \"kioskSubtext\": \"We are committed to providing efficient and courteous service.\", \"primaryColor\": \"#2563eb\", \"backgroundUrl\": null, \"bannerSubtext\": \"Sign in to manage queues, counters, and analytics.\", \"displayLayout\": \"design2\", \"feature1Title\": \"Real-Time Tracking\", \"feature2Title\": \"Multi-Counter Management\", \"feature3Title\": \"Data & Analytics\", \"googleAuthUrl\": \"/auth/google/redirect\", \"loginHeadline\": \"Sign In\", \"loginSubtitle\": \"Sign in to continue\", \"registerTitle\": \"Student Registration\", \"kioskBannerUrl\": null, \"publicQueueUrl\": \"/public-queue\", \"bannerHeadline1\": \"Welcome to\", \"bannerHeadline2\": \"OptiQueue\", \"kioskStep1Title\": \"OptiQueue - Optimize Your Flow\", \"kioskWelcomeText\": \"Welcome to the Queue System.\", \"loginSubheadline\": \"Access your OptiQueue account to manage queues and services\", \"newsFlashEnabled\": true, \"registerSubtitle\": \"Enter details below to create your account\", \"announcementVoice\": \"Microsoft Ana Online (Natural) - English (United States)\", \"displayFooterText\": \"© 2026 OptiQueue. All rights reserved\", \"ticketHeaderLine1\": \"MANUEL S. ENVERGA UNIVERSITY\", \"ticketHeaderLine2\": \"FOUNDATION - CANDELARIA INC.\", \"displayHeaderLine1\": \"MANUEL S. ENVERGA UNIVERSITY\", \"displayHeaderLine2\": \"FOUNDATION - CANDELARIA INC.\", \"registerNoticeTitle\": \"Verification Required\", \"registerNoticeMessage\": \"Your Full Name, Birthday, and Student ID must match school records.\"}','2026-02-10 12:09:41');
/*!40000 ALTER TABLE `login_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000000_create_users_table',1),(2,'0001_01_01_000001_create_cache_table',1),(3,'0001_01_01_000002_create_jobs_table',1),(4,'0001_01_01_000003_create_optiqueue_tables',1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `news_flash_items`
--

DROP TABLE IF EXISTS `news_flash_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `news_flash_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `order` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `news_flash_items`
--

LOCK TABLES `news_flash_items` WRITE;
/*!40000 ALTER TABLE `news_flash_items` DISABLE KEYS */;
INSERT INTO `news_flash_items` VALUES (1,'Just in: Officials report an ongoing situation that may impact residents in the area. Relevant agencies are now coordinating to address the issue, and the public is advised to stay alert and follow official announcements. Updates will be provided as more information becomes available.',1,0,'2026-02-10 07:17:04'),(2,'Breaking news just in. Authorities have confirmed an developing situation affecting the local community. Officials are currently assessing the matter and advising the public to remain calm and stay tuned for verified updates. Further details will be released as soon as more information becomes available.',1,0,'2026-02-10 07:17:09');
/*!40000 ALTER TABLE `news_flash_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notice`
--

DROP TABLE IF EXISTS `notice`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notice` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `note` text COLLATE utf8mb4_unicode_ci,
  `date` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notice`
--

LOCK TABLES `notice` WRITE;
/*!40000 ALTER TABLE `notice` DISABLE KEYS */;
/*!40000 ALTER TABLE `notice` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pending_users`
--

DROP TABLE IF EXISTS `pending_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pending_users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `birthday` date DEFAULT NULL,
  `aid` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pending_users_email_unique` (`email`),
  UNIQUE KEY `pending_users_username_unique` (`username`),
  KEY `pending_users_reviewed_by_foreign` (`reviewed_by`),
  KEY `pending_users_aid_index` (`aid`),
  CONSTRAINT `pending_users_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pending_users`
--

LOCK TABLES `pending_users` WRITE;
/*!40000 ALTER TABLE `pending_users` DISABLE KEYS */;
/*!40000 ALTER TABLE `pending_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qr_scans`
--

DROP TABLE IF EXISTS `qr_scans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `qr_scans` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `scanned` tinyint(1) NOT NULL DEFAULT '0',
  `scanned_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `qr_scans_token_unique` (`token`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qr_scans`
--

LOCK TABLES `qr_scans` WRITE;
/*!40000 ALTER TABLE `qr_scans` DISABLE KEYS */;
INSERT INTO `qr_scans` VALUES (1,'f96734cc0d6e4676d0a69a3a59746e03',0,NULL),(2,'c9bc51ab755e4aa64b9b411964a6b962',0,NULL),(3,'bc5e772a6a80400ac4723396f520479f',0,NULL),(4,'2cdf922ca40c17d7bda390be1be8ff1f',0,NULL),(5,'ff66864ddfc7129d9480138a8d397402',0,NULL),(6,'a0f3aa6fc6dc0555cd9d0aade875662a',0,NULL),(7,'fd8e71520f3c5e3c89b778ed36427833',0,NULL),(8,'e8c6e11720a9e09702014c0d8a831120',0,NULL),(9,'5197147149428032b940853bc016401c',0,NULL),(10,'01cfe83d1a50b92a25ebc92c70450d97',0,NULL),(11,'c2297dda1894ac381d905c80035ae139',0,NULL),(12,'7719909bda062261d2c758b66f657c2b',0,NULL),(13,'39f6b3927e93b100dd4b4a87b9e7a61d',0,NULL),(14,'f302a9306eea1cfd1b46b750514bfc86',0,NULL),(15,'a6203df7d9ebb118d6bf79ed4d6d988a',0,NULL),(16,'2c95fc2cd847bd45165a112f3ae11c0e',0,NULL);
/*!40000 ALTER TABLE `qr_scans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `queues`
--

DROP TABLE IF EXISTS `queues`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `queues` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `service_id` bigint unsigned NOT NULL,
  `transferred_service_id` bigint unsigned DEFAULT NULL,
  `customer_id` bigint unsigned NOT NULL,
  `ticket_number` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `called` tinyint(1) NOT NULL DEFAULT '0',
  `preferred_prefix` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `transferred_ticket` tinyint(1) NOT NULL DEFAULT '0',
  `default_number` int unsigned NOT NULL DEFAULT '0',
  `missed` tinyint(1) NOT NULL DEFAULT '0',
  `created_datetime` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `created_from` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'station',
  `was_no_show` tinyint(1) NOT NULL DEFAULT '0',
  `canceled_by_user` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `queues_token_unique` (`token`),
  KEY `queues_service_id_index` (`service_id`),
  KEY `queues_transferred_service_id_index` (`transferred_service_id`),
  KEY `queues_customer_id_index` (`customer_id`),
  KEY `queues_service_id_called_missed_index` (`service_id`,`called`,`missed`),
  KEY `queues_user_id_created_datetime_index` (`user_id`,`created_datetime`),
  CONSTRAINT `queues_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  CONSTRAINT `queues_service_id_foreign` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`),
  CONSTRAINT `queues_transferred_service_id_foreign` FOREIGN KEY (`transferred_service_id`) REFERENCES `services` (`id`),
  CONSTRAINT `queues_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `queues`
--

LOCK TABLES `queues` WRITE;
/*!40000 ALTER TABLE `queues` DISABLE KEYS */;
INSERT INTO `queues` VALUES (1,2,2,1,'1000',0,'ENR',0,1000,0,'2026-02-10 08:28:20','f96734cc0d6e4676d0a69a3a59746e03',NULL,'station',0,0),(2,2,2,2,'1001',1,'ENR',0,1000,0,'2026-02-10 07:25:20','c9bc51ab755e4aa64b9b411964a6b962',NULL,'station',0,0),(3,2,2,3,'1002',1,'ENR',0,1000,0,'2026-02-10 07:25:21','bc5e772a6a80400ac4723396f520479f',NULL,'station',0,0),(4,2,2,4,'1003',1,'ENR',0,1000,0,'2026-02-10 07:25:24','2cdf922ca40c17d7bda390be1be8ff1f',NULL,'station',0,0),(5,2,2,5,'1004',1,'ENR',0,1000,0,'2026-02-10 07:25:30','ff66864ddfc7129d9480138a8d397402',NULL,'station',0,0),(6,1,1,6,'1000',1,'PRY',0,1000,1,'2026-02-10 07:56:38','a0f3aa6fc6dc0555cd9d0aade875662a',NULL,'station',1,0),(7,1,1,7,'1001',1,'PRY',0,1000,1,'2026-02-10 07:56:44','fd8e71520f3c5e3c89b778ed36427833',NULL,'station',1,0),(8,2,2,8,'1005',1,'ENR',0,1000,0,'2026-02-10 07:56:58','e8c6e11720a9e09702014c0d8a831120',NULL,'station',0,0),(9,1,1,9,'1002',1,'PRY',0,1000,0,'2026-02-10 10:31:28','5197147149428032b940853bc016401c',NULL,'station',0,0),(10,1,1,10,'1003',1,'PRY',0,1000,0,'2026-02-10 10:31:32','01cfe83d1a50b92a25ebc92c70450d97',NULL,'station',0,0),(11,1,1,11,'1004',1,'PRY',0,1000,0,'2026-02-10 10:31:35','c2297dda1894ac381d905c80035ae139',NULL,'station',0,0),(12,1,1,12,'1005',0,'PRY',0,1000,0,'2026-02-10 10:31:38','7719909bda062261d2c758b66f657c2b',NULL,'station',0,0),(13,1,1,13,'1006',0,'PRY',0,1000,0,'2026-02-10 10:31:41','39f6b3927e93b100dd4b4a87b9e7a61d',NULL,'station',0,0),(14,1,1,14,'1007',0,'PRY',0,1000,0,'2026-02-10 10:46:58','f302a9306eea1cfd1b46b750514bfc86',NULL,'station',0,0),(15,5,5,15,'1000',0,'CC',0,1000,0,'2026-02-10 11:25:39','a6203df7d9ebb118d6bf79ed4d6d988a',NULL,'station',0,0),(16,1,1,16,'1000',0,'PRY',0,1000,0,'2026-02-10 16:29:57','2c95fc2cd847bd45165a112f3ae11c0e',NULL,'station',0,0);
/*!40000 ALTER TABLE `queues` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `department_id` bigint unsigned NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `default_number` int unsigned NOT NULL DEFAULT '0',
  `prefix` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Active',
  `instructions` text COLLATE utf8mb4_unicode_ci,
  `datecreated` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `services_department_id_index` (`department_id`),
  CONSTRAINT `services_department_id_foreign` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES (1,1,'PRIORITY-REGISTRAR',1000,'PRY','Active','PWD/Pregnant/Elderly','2026-02-10 06:51:29'),(2,1,'REGISTRAR-ENROLLMENT',1000,'ENR','Active','Enrollment 2nd Sem 25-26','2026-02-10 06:52:05'),(3,2,'PRIORITY-CASHIER',1000,'CA','Active','PWD/Pregnant/Elderly','2026-02-10 06:52:35'),(4,2,'CASHIER-ENROLLMENT',1000,'CU','Active','ENROLLMENT','2026-02-10 06:53:10'),(5,2,'PAY/ASK',1000,'CC','Active','For payments and service inquiries, please select this option.','2026-02-10 07:12:13'),(6,3,'PRIORITY-ACCOUNTING',1000,'AA','Active','PWD/Pregnant/Elderly','2026-02-10 07:12:45'),(7,3,'ASSESSMENT-ENROLLMENT',1000,'AB','Active','FOR ENROLLMENT PROCESS ONLY (Please do not press unless directed by the counter staff. Unauthorized use may void your ticket.)','2026-02-10 07:13:32'),(8,3,'ASSESSMENT',1000,'AC','Active','For assessments and evaluations, please select this option.','2026-02-10 07:13:57');
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_activity` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_list`
--

DROP TABLE IF EXISTS `student_list`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_list` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `birthday` date NOT NULL,
  `aid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `student_list_aid_unique` (`aid`),
  KEY `student_list_aid_index` (`aid`),
  KEY `student_list_full_name_index` (`full_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_list`
--

LOCK TABLES `student_list` WRITE;
/*!40000 ALTER TABLE `student_list` DISABLE KEYS */;
/*!40000 ALTER TABLE `student_list` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_tickets`
--

DROP TABLE IF EXISTS `student_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_tickets` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `queue_id` bigint unsigned NOT NULL,
  `ticket_number` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'waiting',
  `position` int unsigned NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `student_tickets_user_id_index` (`user_id`),
  KEY `student_tickets_queue_id_index` (`queue_id`),
  CONSTRAINT `student_tickets_queue_id_foreign` FOREIGN KEY (`queue_id`) REFERENCES `queues` (`id`),
  CONSTRAINT `student_tickets_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_tickets`
--

LOCK TABLES `student_tickets` WRITE;
/*!40000 ALTER TABLE `student_tickets` DISABLE KEYS */;
/*!40000 ALTER TABLE `student_tickets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_logs`
--

DROP TABLE IF EXISTS `user_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `action` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` text COLLATE utf8mb4_unicode_ci,
  `ip_address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_logs_user_id_index` (`user_id`),
  KEY `user_logs_action_index` (`action`),
  KEY `user_logs_created_at_index` (`created_at`),
  CONSTRAINT `user_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_logs`
--

LOCK TABLES `user_logs` WRITE;
/*!40000 ALTER TABLE `user_logs` DISABLE KEYS */;
INSERT INTO `user_logs` VALUES (1,1,'LOGOUT','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 06:18:19'),(2,3,'LOGIN','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 06:19:07'),(3,3,'LOGOUT','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 06:48:40'),(4,1,'LOGIN','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 06:48:52'),(5,1,'UPDATE_USER','{\"id\":1,\"email\":\"admin@optiqueue.online\",\"role\":\"Administrator\",\"status\":\"Active\",\"assignedCounterId\":1,\"isSuspended\":false}','172.21.0.1','2026-02-10 08:05:39'),(6,1,'LOGOUT','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 10:56:49'),(7,1,'LOGIN','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 10:57:19'),(8,1,'LOGOUT','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 11:28:03'),(9,1,'LOGIN','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 11:36:42'),(10,1,'LOGIN','{\"guard\":\"web\"}','172.21.0.1','2026-02-10 16:29:35');
/*!40000 ALTER TABLE `user_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Student',
  `assigned_counter_id` bigint unsigned DEFAULT NULL,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Active',
  `logged_in` tinyint(1) NOT NULL DEFAULT '0',
  `reset_token` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `student_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `total_queues_created` int unsigned NOT NULL DEFAULT '0',
  `total_no_shows` int unsigned NOT NULL DEFAULT '0',
  `total_canceled` int unsigned NOT NULL DEFAULT '0',
  `is_suspended` tinyint(1) NOT NULL DEFAULT '0',
  `suspended_until` timestamp NULL DEFAULT NULL,
  `suspension_reason` text COLLATE utf8mb4_unicode_ci,
  `queue_credits` int unsigned NOT NULL DEFAULT '5',
  `last_credit_reset` timestamp NULL DEFAULT NULL,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_username_unique` (`username`),
  UNIQUE KEY `users_email_unique` (`email`),
  UNIQUE KEY `users_student_id_unique` (`student_id`),
  KEY `users_role_index` (`role`),
  KEY `users_assigned_counter_id_index` (`assigned_counter_id`),
  KEY `users_last_credit_reset_index` (`last_credit_reset`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Administrator','admin','admin@optiqueue.online','2026-02-10 06:13:52','$2y$12$QhC071JLuv2K68vFRpFATeWxz6GvzisX37t5ukut0O/gcPhfvQRMW','Administrator',1,'Active',0,NULL,NULL,0,0,0,0,NULL,NULL,5,NULL,NULL,'2026-02-10 06:13:53','2026-02-10 08:05:39'),(2,'Staff Member','staff','staff@optiqueue.online','2026-02-10 06:13:53','$2y$12$XabirvqqN6EFVVaUOr6MZOeIX9ctZA6KheSXUg91urR6mX5sv5SFa','Staff',NULL,'Active',0,NULL,NULL,0,0,0,0,NULL,NULL,5,NULL,NULL,'2026-02-10 06:13:53','2026-02-10 06:13:53'),(3,'Student User','student','student@optiqueue.online','2026-02-10 06:13:53','$2y$12$1gWwqzDmTTvFpyWqM4pGQeIXO0QIXuIe.pA7bTxopV6F04JuqZw9W','Student',NULL,'Active',0,NULL,'2024-0001',0,0,0,0,NULL,NULL,5,NULL,NULL,'2026-02-10 06:13:53','2026-02-10 06:34:41');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `videos`
--

DROP TABLE IF EXISTS `videos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `videos` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_loop` tinyint(1) NOT NULL DEFAULT '0',
  `is_selected` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `videos`
--

LOCK TABLES `videos` WRITE;
/*!40000 ALTER TABLE `videos` DISABLE KEYS */;
INSERT INTO `videos` VALUES (1,'ccs promotional video 2025','https://res.cloudinary.com/dv1r9qb6p/video/upload/v1770707803/video-advertisements/mg2lvyqkbcuaitqqao8r.mp4',1,0);
/*!40000 ALTER TABLE `videos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'optiqueue_db'
--

--
-- Dumping routines for database 'optiqueue_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-02-10 17:29:43
