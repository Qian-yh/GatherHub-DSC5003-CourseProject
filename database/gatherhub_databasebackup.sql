-- MySQL dump 10.13  Distrib 26.10.0, for Win64 (x86_64)
--
-- Host: localhost    Database: gatherhub
-- ------------------------------------------------------
-- Server version	26.10.0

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
SET @MYSQLDUMP_TEMP_LOG_BIN = @@SESSION.SQL_LOG_BIN;
SET @@SESSION.SQL_LOG_BIN= 0;

--
-- GTID state at the beginning of the backup 
--

SET @@GLOBAL.GTID_PURGED=/*!80000 '+'*/ 'e74f9c3c-eda6-11f1-83e1-00ff0c0592cf:1-50';

--
-- Table structure for table `activities`
--

DROP TABLE IF EXISTS `activities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activities` (
  `activity_id` int NOT NULL,
  `group_id` int NOT NULL,
  `title` varchar(100) NOT NULL,
  `type` varchar(30) NOT NULL,
  `start_time` datetime DEFAULT NULL,
  `end_time` datetime DEFAULT NULL,
  `location` varchar(200) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'planned',
  PRIMARY KEY (`activity_id`),
  KEY `idx_activities_group_time` (`group_id`,`start_time`),
  CONSTRAINT `activities_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `activity_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `activities_chk_1` CHECK (((`end_time` is null) or (`start_time` is null) or (`end_time` >= `start_time`))),
  CONSTRAINT `activities_chk_2` CHECK ((`status` in (_utf8mb4'planned',_utf8mb4'confirmed',_utf8mb4'done',_utf8mb4'cancelled')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activities`
--

LOCK TABLES `activities` WRITE;
/*!40000 ALTER TABLE `activities` DISABLE KEYS */;
INSERT INTO `activities` VALUES (1,1,'Flight to Tokyo','transport','2026-12-20 08:00:00','2026-12-20 13:00:00','HKG -> NRT','confirmed'),(2,1,'Hotel Shinjuku','accommodation','2026-12-20 15:00:00','2026-12-24 11:00:00','Shinjuku, Tokyo','confirmed'),(3,1,'Sushi dinner','meal','2026-12-21 19:00:00','2026-12-21 21:00:00','Tsukiji','planned'),(4,1,'Mt Fuji day trip','tour','2026-12-22 07:00:00','2026-12-22 19:00:00','Kawaguchiko','planned'),(5,2,'Dinner venue','meal','2026-12-30 19:00:00','2026-12-30 22:00:00','Tsim Sha Tsui','planned');
/*!40000 ALTER TABLE `activities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `activity_groups`
--

DROP TABLE IF EXISTS `activity_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_groups` (
  `group_id` int NOT NULL,
  `name` varchar(100) NOT NULL,
  `type` varchar(30) NOT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `total_budget` decimal(12,2) DEFAULT NULL,
  `creator_id` int NOT NULL,
  PRIMARY KEY (`group_id`),
  KEY `creator_id` (`creator_id`),
  CONSTRAINT `activity_groups_ibfk_1` FOREIGN KEY (`creator_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `activity_groups_chk_1` CHECK (((`end_date` is null) or (`start_date` is null) or (`end_date` >= `start_date`))),
  CONSTRAINT `activity_groups_chk_2` CHECK (((`total_budget` is null) or (`total_budget` >= 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_groups`
--

LOCK TABLES `activity_groups` WRITE;
/*!40000 ALTER TABLE `activity_groups` DISABLE KEYS */;
INSERT INTO `activity_groups` VALUES (1,'Tokyo Trip','travel','2026-12-20','2026-12-24',26000.00,1),(2,'Year-end Dinner','party','2026-12-30','2026-12-30',3000.00,5);
/*!40000 ALTER TABLE `activity_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `activity_participants`
--

DROP TABLE IF EXISTS `activity_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_participants` (
  `activity_id` int NOT NULL,
  `user_id` int NOT NULL,
  `status` varchar(10) NOT NULL DEFAULT 'pending',
  PRIMARY KEY (`activity_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `activity_participants_ibfk_1` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`activity_id`) ON DELETE CASCADE,
  CONSTRAINT `activity_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `activity_participants_chk_1` CHECK ((`status` in (_utf8mb4'joined',_utf8mb4'pending')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_participants`
--

LOCK TABLES `activity_participants` WRITE;
/*!40000 ALTER TABLE `activity_participants` DISABLE KEYS */;
INSERT INTO `activity_participants` VALUES (1,1,'joined'),(1,2,'joined'),(1,3,'joined'),(1,4,'joined'),(2,1,'joined'),(2,2,'joined'),(2,3,'joined'),(2,4,'joined'),(3,1,'joined'),(3,2,'joined'),(3,3,'joined'),(3,4,'pending'),(4,1,'joined'),(4,2,'joined'),(5,2,'joined'),(5,5,'joined'),(5,6,'joined');
/*!40000 ALTER TABLE `activity_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_participants`
--

DROP TABLE IF EXISTS `booking_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_participants` (
  `booking_id` int NOT NULL,
  `user_id` int NOT NULL,
  `status` varchar(10) NOT NULL DEFAULT 'joined',
  PRIMARY KEY (`booking_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `booking_participants_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE CASCADE,
  CONSTRAINT `booking_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `booking_participants_chk_1` CHECK ((`status` in (_utf8mb4'joined',_utf8mb4'pending')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_participants`
--

LOCK TABLES `booking_participants` WRITE;
/*!40000 ALTER TABLE `booking_participants` DISABLE KEYS */;
INSERT INTO `booking_participants` VALUES (1,1,'joined'),(1,2,'joined'),(1,3,'joined'),(1,4,'joined'),(2,1,'joined'),(2,2,'joined'),(2,3,'joined'),(2,4,'joined'),(3,1,'joined'),(3,2,'joined'),(4,2,'pending'),(4,5,'joined'),(4,6,'joined');
/*!40000 ALTER TABLE `booking_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `booking_id` int NOT NULL,
  `group_id` int NOT NULL,
  `activity_id` int DEFAULT NULL,
  `type` varchar(30) NOT NULL,
  `provider` varchar(100) DEFAULT NULL,
  `total_cost` decimal(12,2) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  PRIMARY KEY (`booking_id`),
  KEY `activity_id` (`activity_id`),
  KEY `idx_bookings_group_status` (`group_id`,`status`),
  CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `activity_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`activity_id`) ON DELETE SET NULL,
  CONSTRAINT `bookings_chk_1` CHECK ((`total_cost` >= 0)),
  CONSTRAINT `bookings_chk_2` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'confirmed',_utf8mb4'cancelled')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (1,1,2,'hotel','Hotel Gracery Shinjuku',8000.00,'confirmed'),(2,1,1,'flight','ANA',12000.00,'confirmed'),(3,1,NULL,'insurance','AXA Travel',400.00,'confirmed'),(4,2,5,'restaurant','Haidilao TST',1500.00,'pending');
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `budgets`
--

DROP TABLE IF EXISTS `budgets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `budgets` (
  `budget_id` int NOT NULL,
  `group_id` int NOT NULL,
  `category` varchar(30) NOT NULL,
  `planned_amount` decimal(12,2) NOT NULL,
  PRIMARY KEY (`budget_id`),
  UNIQUE KEY `group_id` (`group_id`,`category`),
  CONSTRAINT `budgets_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `activity_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `budgets_chk_1` CHECK ((`planned_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `budgets`
--

LOCK TABLES `budgets` WRITE;
/*!40000 ALTER TABLE `budgets` DISABLE KEYS */;
INSERT INTO `budgets` VALUES (1,1,'accommodation',9000.00),(2,1,'transport',13000.00),(3,1,'food',3000.00),(4,1,'other',1000.00),(5,2,'food',2000.00),(6,2,'drinks',1000.00);
/*!40000 ALTER TABLE `budgets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `candidates`
--

DROP TABLE IF EXISTS `candidates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `candidates` (
  `candidate_id` int NOT NULL,
  `activity_id` int NOT NULL,
  `title` varchar(100) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `submitter_id` int NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'open',
  PRIMARY KEY (`candidate_id`),
  KEY `activity_id` (`activity_id`),
  KEY `submitter_id` (`submitter_id`),
  CONSTRAINT `candidates_ibfk_1` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`activity_id`) ON DELETE CASCADE,
  CONSTRAINT `candidates_ibfk_2` FOREIGN KEY (`submitter_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `candidates_chk_1` CHECK ((`status` in (_utf8mb4'open',_utf8mb4'selected',_utf8mb4'rejected')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `candidates`
--

LOCK TABLES `candidates` WRITE;
/*!40000 ALTER TABLE `candidates` DISABLE KEYS */;
INSERT INTO `candidates` VALUES (1,3,'Sushi Dai','Famous counter sushi, long queue',2,'open'),(2,3,'Sushi Zanmai','Chain, no queue, open late',3,'open'),(3,5,'Hotpot place','Hotpot, good for a group',5,'open'),(4,5,'Italian bistro','Quieter, set menu',6,'open');
/*!40000 ALTER TABLE `candidates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `expense_payers`
--

DROP TABLE IF EXISTS `expense_payers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expense_payers` (
  `expense_id` int NOT NULL,
  `user_id` int NOT NULL,
  `paid_amount` decimal(12,2) NOT NULL,
  PRIMARY KEY (`expense_id`,`user_id`),
  KEY `idx_payers_user_amount` (`user_id`,`paid_amount`),
  CONSTRAINT `expense_payers_ibfk_1` FOREIGN KEY (`expense_id`) REFERENCES `expenses` (`expense_id`) ON DELETE CASCADE,
  CONSTRAINT `expense_payers_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `expense_payers_chk_1` CHECK ((`paid_amount` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expense_payers`
--

LOCK TABLES `expense_payers` WRITE;
/*!40000 ALTER TABLE `expense_payers` DISABLE KEYS */;
INSERT INTO `expense_payers` VALUES (4,1,400.00),(8,1,600.00),(1,1,5000.00),(8,2,400.00),(7,2,1000.00),(3,2,1200.00),(1,2,3000.00),(7,3,600.00),(2,3,2400.00),(5,4,12000.00),(6,5,1500.00);
/*!40000 ALTER TABLE `expense_payers` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_payer_is_member` BEFORE INSERT ON `expense_payers` FOR EACH ROW BEGIN
  IF NOT EXISTS (SELECT * FROM expenses e, group_members m
                 WHERE e.expense_id = NEW.expense_id
                   AND m.group_id = e.group_id
                   AND m.user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payer is not a member of this group';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `expense_shares`
--

DROP TABLE IF EXISTS `expense_shares`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expense_shares` (
  `expense_id` int NOT NULL,
  `user_id` int NOT NULL,
  `share_type` varchar(10) NOT NULL DEFAULT 'equal',
  `share_value` decimal(12,2) DEFAULT NULL,
  PRIMARY KEY (`expense_id`,`user_id`),
  KEY `idx_shares_user` (`user_id`,`expense_id`),
  CONSTRAINT `expense_shares_ibfk_1` FOREIGN KEY (`expense_id`) REFERENCES `expenses` (`expense_id`) ON DELETE CASCADE,
  CONSTRAINT `expense_shares_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `expense_shares_chk_1` CHECK ((`share_type` in (_utf8mb4'equal',_utf8mb4'fixed',_utf8mb4'percentage',_utf8mb4'share'))),
  CONSTRAINT `expense_shares_chk_2` CHECK (((`share_value` is null) or (`share_value` >= 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expense_shares`
--

LOCK TABLES `expense_shares` WRITE;
/*!40000 ALTER TABLE `expense_shares` DISABLE KEYS */;
INSERT INTO `expense_shares` VALUES (1,1,'equal',NULL),(1,2,'equal',NULL),(1,3,'equal',NULL),(1,4,'equal',NULL),(2,1,'fixed',1000.00),(2,2,'fixed',800.00),(2,3,'fixed',600.00),(3,1,'equal',NULL),(3,2,'equal',NULL),(4,1,'percentage',50.00),(4,2,'percentage',50.00),(5,1,'share',1.00),(5,2,'share',1.00),(5,3,'share',2.00),(5,4,'share',1.00),(6,2,'equal',NULL),(6,5,'equal',NULL),(6,6,'equal',NULL),(7,1,'equal',NULL),(7,2,'equal',NULL),(7,3,'equal',NULL),(7,4,'equal',NULL),(8,1,'share',1.00),(8,2,'share',1.00),(8,3,'share',2.00),(8,4,'share',1.00);
/*!40000 ALTER TABLE `expense_shares` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_sharer_is_member` BEFORE INSERT ON `expense_shares` FOR EACH ROW BEGIN
  IF NOT EXISTS (SELECT * FROM expenses e, group_members m
                 WHERE e.expense_id = NEW.expense_id
                   AND m.group_id = e.group_id
                   AND m.user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Share holder is not a member of this group';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `expenses`
--

DROP TABLE IF EXISTS `expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expenses` (
  `expense_id` int NOT NULL,
  `group_id` int NOT NULL,
  `activity_id` int DEFAULT NULL,
  `description` varchar(200) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `expense_date` date NOT NULL,
  `creator_id` int NOT NULL,
  PRIMARY KEY (`expense_id`),
  KEY `activity_id` (`activity_id`),
  KEY `creator_id` (`creator_id`),
  KEY `idx_expenses_group_date` (`group_id`,`expense_date`),
  CONSTRAINT `expenses_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `activity_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `expenses_ibfk_2` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`activity_id`) ON DELETE SET NULL,
  CONSTRAINT `expenses_ibfk_3` FOREIGN KEY (`creator_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `expenses_chk_1` CHECK ((`amount` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expenses`
--

LOCK TABLES `expenses` WRITE;
/*!40000 ALTER TABLE `expenses` DISABLE KEYS */;
INSERT INTO `expenses` VALUES (1,1,2,'Hotel, 4 nights',8000.00,'2026-12-20',1),(2,1,3,'Sushi dinner',2400.00,'2026-12-21',3),(3,1,4,'Fuji bus tickets',1200.00,'2026-12-22',2),(4,1,NULL,'Travel insurance',400.00,'2026-12-10',1),(5,1,1,'Flight tickets',12000.00,'2026-12-01',4),(6,2,5,'Year-end dinner',1500.00,'2026-12-30',5),(7,1,3,'Karaoke after dinner',1600.00,'2026-12-21',2),(8,1,3,'涩谷居酒屋夜宵',1000.00,'2026-12-21',1);
/*!40000 ALTER TABLE `expenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `group_members`
--

DROP TABLE IF EXISTS `group_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `group_members` (
  `group_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role` varchar(10) NOT NULL DEFAULT 'member',
  `joined_at` datetime NOT NULL,
  PRIMARY KEY (`group_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `group_members_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `activity_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `group_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `group_members_chk_1` CHECK ((`role` in (_utf8mb4'admin',_utf8mb4'member')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `group_members`
--

LOCK TABLES `group_members` WRITE;
/*!40000 ALTER TABLE `group_members` DISABLE KEYS */;
INSERT INTO `group_members` VALUES (1,1,'admin','2026-11-05 12:00:00'),(1,2,'member','2026-11-05 12:10:00'),(1,3,'member','2026-11-05 12:20:00'),(1,4,'member','2026-11-06 08:00:00'),(2,2,'member','2026-11-11 09:00:00'),(2,5,'admin','2026-11-10 18:00:00'),(2,6,'member','2026-11-10 18:05:00');
/*!40000 ALTER TABLE `group_members` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `settlements`
--

DROP TABLE IF EXISTS `settlements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `settlements` (
  `settlement_id` int NOT NULL,
  `group_id` int NOT NULL,
  `from_user_id` int NOT NULL,
  `to_user_id` int NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `status` varchar(10) NOT NULL DEFAULT 'pending',
  `settled_at` datetime DEFAULT NULL,
  PRIMARY KEY (`settlement_id`),
  KEY `from_user_id` (`from_user_id`),
  KEY `to_user_id` (`to_user_id`),
  KEY `idx_settlements_group_status` (`group_id`,`status`),
  CONSTRAINT `settlements_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `activity_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `settlements_ibfk_2` FOREIGN KEY (`from_user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `settlements_ibfk_3` FOREIGN KEY (`to_user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `settlements_chk_1` CHECK ((`amount` > 0)),
  CONSTRAINT `settlements_chk_2` CHECK ((`from_user_id` <> `to_user_id`)),
  CONSTRAINT `settlements_chk_3` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'done')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settlements`
--

LOCK TABLES `settlements` WRITE;
/*!40000 ALTER TABLE `settlements` DISABLE KEYS */;
INSERT INTO `settlements` VALUES (1,2,6,5,500.00,'done','2026-12-31 10:00:00'),(2,2,2,5,500.00,'done','2026-12-31 15:00:00'),(3,1,3,4,4800.00,'done','2026-12-02 18:56:12'),(4,1,1,4,1200.00,'pending',NULL),(5,1,2,4,1200.00,'pending',NULL);
/*!40000 ALTER TABLE `settlements` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_settlement_members` BEFORE INSERT ON `settlements` FOR EACH ROW BEGIN
  IF NOT EXISTS (SELECT * FROM group_members m
                 WHERE m.group_id = NEW.group_id AND m.user_id = NEW.from_user_id)
     OR NOT EXISTS (SELECT * FROM group_members m
                 WHERE m.group_id = NEW.group_id AND m.user_id = NEW.to_user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Settlement users must be members of this group';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` char(60) NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'alice','alice@example.com','hash_alice','2026-11-01 09:00:00'),(2,'bob','bob@example.com','hash_bob','2026-11-01 09:05:00'),(3,'carol','carol@example.com','hash_carol','2026-11-02 10:00:00'),(4,'dave','dave@example.com','hash_dave','2026-11-02 10:30:00'),(5,'erin','erin@example.com','hash_erin','2026-11-03 11:00:00'),(6,'frank','frank@example.com','hash_frank','2026-11-03 11:30:00');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `v_balance`
--

DROP TABLE IF EXISTS `v_balance`;
/*!50001 DROP VIEW IF EXISTS `v_balance`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_balance` AS SELECT 
 1 AS `group_id`,
 1 AS `user_id`,
 1 AS `total_paid`,
 1 AS `total_owed`,
 1 AS `balance`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_candidate_score`
--

DROP TABLE IF EXISTS `v_candidate_score`;
/*!50001 DROP VIEW IF EXISTS `v_candidate_score`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_candidate_score` AS SELECT 
 1 AS `activity_id`,
 1 AS `candidate_id`,
 1 AS `title`,
 1 AS `votes`,
 1 AS `avg_score`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_owed`
--

DROP TABLE IF EXISTS `v_owed`;
/*!50001 DROP VIEW IF EXISTS `v_owed`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_owed` AS SELECT 
 1 AS `expense_id`,
 1 AS `user_id`,
 1 AS `owed`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_owed_by_member`
--

DROP TABLE IF EXISTS `v_owed_by_member`;
/*!50001 DROP VIEW IF EXISTS `v_owed_by_member`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_owed_by_member` AS SELECT 
 1 AS `group_id`,
 1 AS `user_id`,
 1 AS `total_owed`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_paid_by_member`
--

DROP TABLE IF EXISTS `v_paid_by_member`;
/*!50001 DROP VIEW IF EXISTS `v_paid_by_member`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_paid_by_member` AS SELECT 
 1 AS `group_id`,
 1 AS `user_id`,
 1 AS `total_paid`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `votes`
--

DROP TABLE IF EXISTS `votes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `votes` (
  `vote_id` int NOT NULL,
  `candidate_id` int NOT NULL,
  `user_id` int NOT NULL,
  `vote_value` int NOT NULL,
  `comment` varchar(500) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`vote_id`),
  UNIQUE KEY `candidate_id` (`candidate_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `votes_ibfk_1` FOREIGN KEY (`candidate_id`) REFERENCES `candidates` (`candidate_id`) ON DELETE CASCADE,
  CONSTRAINT `votes_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `votes_chk_1` CHECK ((`vote_value` between 1 and 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `votes`
--

LOCK TABLES `votes` WRITE;
/*!40000 ALTER TABLE `votes` DISABLE KEYS */;
INSERT INTO `votes` VALUES (1,1,1,5,'Worth the queue','2026-11-20 10:00:00'),(2,1,2,4,NULL,'2026-11-20 10:05:00'),(3,1,3,3,'Queue is too long','2026-11-20 10:10:00'),(4,2,1,3,NULL,'2026-11-20 10:15:00'),(5,2,2,2,NULL,'2026-11-20 10:20:00'),(6,2,3,5,'Convenient','2026-11-20 10:25:00'),(7,2,4,4,NULL,'2026-11-20 10:30:00'),(8,3,5,5,NULL,'2026-11-21 20:00:00'),(9,3,6,2,'Too spicy for me','2026-11-21 20:05:00'),(10,3,2,4,NULL,'2026-11-21 20:10:00'),(11,4,5,3,NULL,'2026-11-21 20:15:00'),(12,4,6,5,NULL,'2026-11-21 20:20:00');
/*!40000 ALTER TABLE `votes` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_voter_is_member` BEFORE INSERT ON `votes` FOR EACH ROW BEGIN
  IF NOT EXISTS (SELECT * FROM candidates c, activities a, group_members m
                 WHERE c.candidate_id = NEW.candidate_id
                   AND a.activity_id = c.activity_id
                   AND m.group_id = a.group_id
                   AND m.user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Voter is not a member of this group';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Dumping routines for database 'gatherhub'
--

--
-- Final view structure for view `v_balance`
--

/*!50001 DROP VIEW IF EXISTS `v_balance`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_balance` AS select `p`.`group_id` AS `group_id`,`p`.`user_id` AS `user_id`,`p`.`total_paid` AS `total_paid`,`o`.`total_owed` AS `total_owed`,(`p`.`total_paid` - `o`.`total_owed`) AS `balance` from (`v_paid_by_member` `p` join `v_owed_by_member` `o`) where ((`p`.`group_id` = `o`.`group_id`) and (`p`.`user_id` = `o`.`user_id`)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_candidate_score`
--

/*!50001 DROP VIEW IF EXISTS `v_candidate_score`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_candidate_score` AS select `c`.`activity_id` AS `activity_id`,`c`.`candidate_id` AS `candidate_id`,`c`.`title` AS `title`,count(`v`.`vote_id`) AS `votes`,avg(`v`.`vote_value`) AS `avg_score` from (`candidates` `c` left join `votes` `v` on((`c`.`candidate_id` = `v`.`candidate_id`))) group by `c`.`activity_id`,`c`.`candidate_id`,`c`.`title` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_owed`
--

/*!50001 DROP VIEW IF EXISTS `v_owed`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_owed` AS select `s`.`expense_id` AS `expense_id`,`s`.`user_id` AS `user_id`,(`e`.`amount` / (select count(0) from `expense_shares` `s2` where (`s2`.`expense_id` = `s`.`expense_id`))) AS `owed` from (`expense_shares` `s` join `expenses` `e`) where ((`s`.`expense_id` = `e`.`expense_id`) and (`s`.`share_type` = 'equal')) union select `s`.`expense_id` AS `expense_id`,`s`.`user_id` AS `user_id`,`s`.`share_value` AS `owed` from `expense_shares` `s` where (`s`.`share_type` = 'fixed') union select `s`.`expense_id` AS `expense_id`,`s`.`user_id` AS `user_id`,((`e`.`amount` * `s`.`share_value`) / 100) AS `owed` from (`expense_shares` `s` join `expenses` `e`) where ((`s`.`expense_id` = `e`.`expense_id`) and (`s`.`share_type` = 'percentage')) union select `s`.`expense_id` AS `expense_id`,`s`.`user_id` AS `user_id`,((`e`.`amount` * `s`.`share_value`) / (select sum(`s2`.`share_value`) from `expense_shares` `s2` where (`s2`.`expense_id` = `s`.`expense_id`))) AS `owed` from (`expense_shares` `s` join `expenses` `e`) where ((`s`.`expense_id` = `e`.`expense_id`) and (`s`.`share_type` = 'share')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_owed_by_member`
--

/*!50001 DROP VIEW IF EXISTS `v_owed_by_member`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_owed_by_member` AS select `owes`.`group_id` AS `group_id`,`owes`.`user_id` AS `user_id`,sum(`owes`.`owed`) AS `total_owed` from (select `e`.`group_id` AS `group_id`,`o`.`user_id` AS `user_id`,`o`.`expense_id` AS `expense_id`,`o`.`owed` AS `owed` from (`v_owed` `o` join `expenses` `e`) where (`o`.`expense_id` = `e`.`expense_id`) union select `m`.`group_id` AS `group_id`,`m`.`user_id` AS `user_id`,NULL AS `NULL`,0 AS `0` from `group_members` `m`) `owes` group by `owes`.`group_id`,`owes`.`user_id` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_paid_by_member`
--

/*!50001 DROP VIEW IF EXISTS `v_paid_by_member`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_paid_by_member` AS select `pays`.`group_id` AS `group_id`,`pays`.`user_id` AS `user_id`,sum(`pays`.`paid`) AS `total_paid` from (select `e`.`group_id` AS `group_id`,`p`.`user_id` AS `user_id`,`p`.`expense_id` AS `expense_id`,`p`.`paid_amount` AS `paid` from (`expense_payers` `p` join `expenses` `e`) where (`p`.`expense_id` = `e`.`expense_id`) union select `m`.`group_id` AS `group_id`,`m`.`user_id` AS `user_id`,NULL AS `NULL`,0 AS `0` from `group_members` `m`) `pays` group by `pays`.`group_id`,`pays`.`user_id` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
SET @@SESSION.SQL_LOG_BIN = @MYSQLDUMP_TEMP_LOG_BIN;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-02 23:00:32
