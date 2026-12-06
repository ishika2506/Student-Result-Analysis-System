-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Dec 05, 2026 at 12:46 PM
-- Server version: 8.0.44
-- PHP Version: 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `osras`
--

-- --------------------------------------------------------

--
-- Table structure for table `batches`
--

DROP TABLE IF EXISTS `batches`;
CREATE TABLE IF NOT EXISTS `batches` (
  `id` int NOT NULL AUTO_INCREMENT,
  `regulation_year` varchar(30) NOT NULL,
  `start_year` int NOT NULL,
  `end_year` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_batch_years` (`regulation_year`,`start_year`,`end_year`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `batches`
--

INSERT INTO `batches` (`id`, `regulation_year`, `start_year`, `end_year`) VALUES
(1, 'R23', 2023, 2027);

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

DROP TABLE IF EXISTS `courses`;
CREATE TABLE IF NOT EXISTS `courses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `dept_id` int NOT NULL,
  `course_code` varchar(30) NOT NULL,
  `course_name` varchar(150) NOT NULL,
  `semester_num` int NOT NULL,
  `credits` int NOT NULL DEFAULT '3',
  `max_internal_marks` int NOT NULL DEFAULT '25',
  `max_external_marks` int NOT NULL DEFAULT '75',
  PRIMARY KEY (`id`),
  UNIQUE KEY `course_code` (`course_code`),
  KEY `fk_course_dept` (`dept_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `dept_id`, `course_code`, `course_name`, `semester_num`, `credits`, `max_internal_marks`, `max_external_marks`) VALUES
(1, 1, 'CS701', 'Cloud Computing', 7, 4, 25, 75),
(2, 1, 'CS702', 'Machine Learning', 7, 4, 25, 75),
(3, 1, 'CS703', 'Cyber Security', 7, 3, 25, 75),
(4, 1, 'CS704', 'Software Engg', 7, 3, 25, 75),
(5, 1, 'CS705', 'Web Tech Lab', 7, 2, 25, 75);

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
CREATE TABLE IF NOT EXISTS `departments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(20) NOT NULL,
  `name` varchar(150) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `departments`
--

INSERT INTO `departments` (`id`, `code`, `name`, `created_at`) VALUES
(1, 'CSE', 'B.Tech CSE (AI & Data Science)', '2026-12-05 12:02:07');

-- --------------------------------------------------------

--
-- Table structure for table `result_semesters`
--

DROP TABLE IF EXISTS `result_semesters`;
CREATE TABLE IF NOT EXISTS `result_semesters` (
  `id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `sgpa` decimal(4,2) NOT NULL,
  `cgpa` decimal(4,2) NOT NULL DEFAULT '0.00',
  `total_credits_earned` int NOT NULL DEFAULT '0',
  `total_backlogs` int NOT NULL DEFAULT '0',
  `result_status` enum('CLEARED','BACKLOG') NOT NULL DEFAULT 'CLEARED',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_result_student_sem` (`student_id`,`semester_id`),
  KEY `fk_res_semester` (`semester_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `result_semesters`
--

INSERT INTO `result_semesters` (`id`, `student_id`, `semester_id`, `sgpa`, `cgpa`, `total_credits_earned`, `total_backlogs`, `result_status`) VALUES
(1, 1, 1, 9.63, 9.63, 16, 0, 'CLEARED'),
(2, 2, 1, 8.38, 8.38, 16, 0, 'CLEARED'),
(3, 3, 1, 2.94, 2.94, 8, 2, 'BACKLOG'),
(4, 4, 1, 9.81, 9.81, 16, 0, 'CLEARED'),
(5, 5, 1, 7.56, 7.56, 16, 0, 'CLEARED'),
(6, 6, 1, 5.69, 5.69, 16, 0, 'CLEARED'),
(7, 7, 1, 9.31, 9.31, 16, 0, 'CLEARED'),
(8, 8, 1, 4.75, 4.75, 12, 1, 'BACKLOG'),
(9, 9, 1, 8.56, 8.56, 16, 0, 'CLEARED'),
(10, 10, 1, 9.31, 9.31, 16, 0, 'CLEARED');

-- --------------------------------------------------------

--
-- Table structure for table `semesters`
--

DROP TABLE IF EXISTS `semesters`;
CREATE TABLE IF NOT EXISTS `semesters` (
  `id` int NOT NULL AUTO_INCREMENT,
  `semester_num` int NOT NULL,
  `label` varchar(60) NOT NULL,
  `academic_year` varchar(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `label` (`label`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `semesters`
--

INSERT INTO `semesters` (`id`, `semester_num`, `label`, `academic_year`) VALUES
(1, 7, 'Semester 7 (2026ÔÇô27)', '2026-27'),
(2, 6, 'Semester 6 (2025ÔÇô26)', '2025-26'),
(3, 5, 'Semester 5 (2025ÔÇô26)', '2025-26');

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

DROP TABLE IF EXISTS `students`;
CREATE TABLE IF NOT EXISTS `students` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `dept_id` int NOT NULL,
  `batch_id` int NOT NULL,
  `roll_number` varchar(40) NOT NULL,
  `full_name` varchar(150) NOT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `current_semester` int NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `roll_number` (`roll_number`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `fk_student_dept` (`dept_id`),
  KEY `fk_student_batch` (`batch_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `user_id`, `dept_id`, `batch_id`, `roll_number`, `full_name`, `gender`, `current_semester`, `created_at`) VALUES
(1, 4, 1, 1, '101', 'Aarav Sharma', NULL, 7, '2026-12-05 12:02:07'),
(2, NULL, 1, 1, '102', 'Bhavna Patel', NULL, 7, '2026-12-05 12:02:07'),
(3, NULL, 1, 1, '103', 'Chirag Verma', NULL, 7, '2026-12-05 12:02:07'),
(4, NULL, 1, 1, '104', 'Divya Nair', NULL, 7, '2026-12-05 12:02:07'),
(5, NULL, 1, 1, '105', 'Eshan Khan', NULL, 7, '2026-12-05 12:02:07'),
(6, NULL, 1, 1, '106', 'Farhan Ali', NULL, 7, '2026-12-05 12:02:07'),
(7, NULL, 1, 1, '107', 'Gauri Deshmukh', NULL, 7, '2026-12-05 12:02:07'),
(8, NULL, 1, 1, '108', 'Harsh Mehta', NULL, 7, '2026-12-05 12:02:07'),
(9, NULL, 1, 1, '109', 'Isha Singhania', NULL, 7, '2026-12-05 12:02:07'),
(10, NULL, 1, 1, '110', 'Jayesh Rathore', NULL, 7, '2026-12-05 12:02:07');

-- --------------------------------------------------------

--
-- Table structure for table `student_marks`
--

DROP TABLE IF EXISTS `student_marks`;
CREATE TABLE IF NOT EXISTS `student_marks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `course_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `internal_marks` decimal(5,2) NOT NULL DEFAULT '0.00',
  `external_marks` decimal(5,2) NOT NULL DEFAULT '0.00',
  `total_marks` decimal(5,2) NOT NULL,
  `grade_letter` varchar(5) NOT NULL,
  `grade_point` int NOT NULL,
  `attempt_number` int NOT NULL DEFAULT '1',
  `status` enum('PASS','FAIL','ABSENT','MALPRACTICE') NOT NULL DEFAULT 'PASS',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_student_course_sem_attempt` (`student_id`,`course_id`,`semester_id`,`attempt_number`),
  KEY `fk_mark_course` (`course_id`),
  KEY `fk_mark_semester` (`semester_id`)
) ENGINE=InnoDB AUTO_INCREMENT=51 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `student_marks`
--

INSERT INTO `student_marks` (`id`, `student_id`, `course_id`, `semester_id`, `internal_marks`, `external_marks`, `total_marks`, `grade_letter`, `grade_point`, `attempt_number`, `status`) VALUES
(1, 1, 1, 1, 23.00, 69.00, 92.00, 'O', 10, 1, 'PASS'),
(2, 1, 2, 1, 22.00, 66.00, 88.00, 'A+', 9, 1, 'PASS'),
(3, 1, 3, 1, 24.00, 71.00, 95.00, 'O', 10, 1, 'PASS'),
(4, 1, 4, 1, 21.00, 63.00, 84.00, 'A+', 9, 1, 'PASS'),
(5, 1, 5, 1, 24.00, 72.00, 96.00, 'O', 10, 1, 'PASS'),
(6, 2, 1, 1, 20.00, 58.00, 78.00, 'A', 8, 1, 'PASS'),
(7, 2, 2, 1, 21.00, 61.00, 82.00, 'A+', 9, 1, 'PASS'),
(8, 2, 3, 1, 18.00, 52.00, 70.00, 'A', 8, 1, 'PASS'),
(9, 2, 4, 1, 19.00, 56.00, 75.00, 'A', 8, 1, 'PASS'),
(10, 2, 5, 1, 22.00, 66.00, 88.00, 'A+', 9, 1, 'PASS'),
(11, 3, 1, 1, 10.00, 22.00, 32.00, 'F', 0, 1, 'FAIL'),
(12, 3, 2, 1, 9.00, 19.00, 28.00, 'F', 0, 1, 'FAIL'),
(13, 3, 3, 1, 15.00, 40.00, 55.00, 'B', 6, 1, 'PASS'),
(14, 3, 4, 1, 13.00, 32.00, 45.00, 'P', 5, 1, 'PASS'),
(15, 3, 5, 1, 16.00, 44.00, 60.00, 'B+', 7, 1, 'PASS'),
(16, 4, 1, 1, 24.00, 70.00, 94.00, 'O', 10, 1, 'PASS'),
(17, 4, 2, 1, 23.00, 68.00, 91.00, 'O', 10, 1, 'PASS'),
(18, 4, 3, 1, 22.00, 67.00, 89.00, 'A+', 9, 1, 'PASS'),
(19, 4, 4, 1, 24.00, 71.00, 95.00, 'O', 10, 1, 'PASS'),
(20, 4, 5, 1, 25.00, 73.00, 98.00, 'O', 10, 1, 'PASS'),
(21, 5, 1, 1, 16.00, 49.00, 65.00, 'B+', 7, 1, 'PASS'),
(22, 5, 2, 1, 18.00, 54.00, 72.00, 'A', 8, 1, 'PASS'),
(23, 5, 3, 1, 17.00, 51.00, 68.00, 'B+', 7, 1, 'PASS'),
(24, 5, 4, 1, 18.00, 52.00, 70.00, 'A', 8, 1, 'PASS'),
(25, 5, 5, 1, 19.00, 56.00, 75.00, 'A', 8, 1, 'PASS'),
(26, 6, 1, 1, 12.00, 30.00, 42.00, 'P', 5, 1, 'PASS'),
(27, 6, 2, 1, 14.00, 36.00, 50.00, 'B', 6, 1, 'PASS'),
(28, 6, 3, 1, 13.00, 35.00, 48.00, 'P', 5, 1, 'PASS'),
(29, 6, 4, 1, 15.00, 40.00, 55.00, 'B', 6, 1, 'PASS'),
(30, 6, 5, 1, 16.00, 46.00, 62.00, 'B+', 7, 1, 'PASS'),
(31, 7, 1, 1, 21.00, 64.00, 85.00, 'A+', 9, 1, 'PASS'),
(32, 7, 2, 1, 22.00, 66.00, 88.00, 'A+', 9, 1, 'PASS'),
(33, 7, 3, 1, 23.00, 67.00, 90.00, 'O', 10, 1, 'PASS'),
(34, 7, 4, 1, 21.00, 61.00, 82.00, 'A+', 9, 1, 'PASS'),
(35, 7, 5, 1, 23.00, 68.00, 91.00, 'O', 10, 1, 'PASS'),
(36, 8, 1, 1, 11.00, 24.00, 35.00, 'F', 0, 1, 'FAIL'),
(37, 8, 2, 1, 16.00, 46.00, 62.00, 'B+', 7, 1, 'PASS'),
(38, 8, 3, 1, 15.00, 43.00, 58.00, 'B', 6, 1, 'PASS'),
(39, 8, 4, 1, 13.00, 35.00, 48.00, 'P', 5, 1, 'PASS'),
(40, 8, 5, 1, 18.00, 52.00, 70.00, 'A', 8, 1, 'PASS'),
(41, 9, 1, 1, 19.00, 55.00, 74.00, 'A', 8, 1, 'PASS'),
(42, 9, 2, 1, 20.00, 60.00, 80.00, 'A+', 9, 1, 'PASS'),
(43, 9, 3, 1, 20.00, 58.00, 78.00, 'A', 8, 1, 'PASS'),
(44, 9, 4, 1, 21.00, 61.00, 82.00, 'A+', 9, 1, 'PASS'),
(45, 9, 5, 1, 21.00, 64.00, 85.00, 'A+', 9, 1, 'PASS'),
(46, 10, 1, 1, 22.00, 66.00, 88.00, 'A+', 9, 1, 'PASS'),
(47, 10, 2, 1, 21.00, 64.00, 85.00, 'A+', 9, 1, 'PASS'),
(48, 10, 3, 1, 23.00, 68.00, 91.00, 'O', 10, 1, 'PASS'),
(49, 10, 4, 1, 22.00, 67.00, 89.00, 'A+', 9, 1, 'PASS'),
(50, 10, 5, 1, 24.00, 70.00, 94.00, 'O', 10, 1, 'PASS');

-- --------------------------------------------------------

--
-- Table structure for table `upload_logs`
--

DROP TABLE IF EXISTS `upload_logs`;
CREATE TABLE IF NOT EXISTS `upload_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `uploaded_by` int DEFAULT NULL,
  `file_name` varchar(255) NOT NULL,
  `records_parsed` int NOT NULL DEFAULT '0',
  `success_count` int NOT NULL DEFAULT '0',
  `error_count` int NOT NULL DEFAULT '0',
  `uploaded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_upload_user` (`uploaded_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `role` enum('ADMIN','HOD','FACULTY','STUDENT') NOT NULL DEFAULT 'STUDENT',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `password_hash`, `full_name`, `role`, `is_active`, `created_at`) VALUES
(1, 'admin@osras.com', '$2a$10$7zSgRtZl60ra2edbn1oM3.xrFOmvwdleuJ0PNUYq9OhHG6TVX1WMG', 'System Admin', 'ADMIN', 1, '2026-12-05 12:26:00'),
(2, 'hod@osras.com', '$2a$10$oDjSeuysUTnDnXLvz237huc0.bYbggn390sJCgFQddhhpQBF82wei', 'Dr. R. Kulkarni (HOD)', 'HOD', 1, '2026-12-05 12:26:00'),
(3, 'faculty@osras.com', '$2a$10$15eKjO1EtPrIVr64L1FEtu5IQPp4785zBZXbfltKDaZfA5afIHZ8m', 'Prof. S. Deshpande', 'FACULTY', 1, '2026-12-05 12:26:00'),
(4, 'student@osras.com', '$2a$10$FjnxFcz1aNcN9tSBEJGK6u8Ew8acgXFdn8HHXsFDWHObwqzoCLCuC', 'Aarav Sharma', 'STUDENT', 1, '2026-12-05 12:26:00');

--
-- Constraints for dumped tables
--

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `fk_course_dept` FOREIGN KEY (`dept_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `result_semesters`
--
ALTER TABLE `result_semesters`
  ADD CONSTRAINT `fk_res_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_res_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `students`
--
ALTER TABLE `students`
  ADD CONSTRAINT `fk_student_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_student_dept` FOREIGN KEY (`dept_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_student_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `student_marks`
--
ALTER TABLE `student_marks`
  ADD CONSTRAINT `fk_mark_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_mark_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_mark_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `upload_logs`
--
ALTER TABLE `upload_logs`
  ADD CONSTRAINT `fk_upload_user` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
