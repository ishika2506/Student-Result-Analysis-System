-- ============================================================================
-- OSRAS (Online Student Result Analysis System) - MySQL 8.4 Schema & Seed
-- Target Database: osras (WAMP MySQL)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS osras
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE osras;

-- 1. Departments
CREATE TABLE IF NOT EXISTS departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Batches / Regulations
CREATE TABLE IF NOT EXISTS batches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  regulation_year VARCHAR(30) NOT NULL,
  start_year INT NOT NULL,
  end_year INT NOT NULL,
  UNIQUE KEY uq_batch_years (regulation_year, start_year, end_year)
) ENGINE=InnoDB;

-- 3. Semesters
CREATE TABLE IF NOT EXISTS semesters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  semester_num INT NOT NULL,
  label VARCHAR(60) NOT NULL UNIQUE,
  academic_year VARCHAR(20) NOT NULL
) ENGINE=InnoDB;

-- 4. Users (RBAC: ADMIN, HOD, FACULTY, STUDENT)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('ADMIN', 'HOD', 'FACULTY', 'STUDENT') NOT NULL DEFAULT 'STUDENT',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Students
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL UNIQUE,
  dept_id INT NOT NULL,
  batch_id INT NOT NULL,
  roll_number VARCHAR(40) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  gender VARCHAR(20) NULL,
  current_semester INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_student_dept FOREIGN KEY (dept_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_student_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Courses
CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dept_id INT NOT NULL,
  course_code VARCHAR(30) NOT NULL UNIQUE,
  course_name VARCHAR(150) NOT NULL,
  semester_num INT NOT NULL,
  credits INT NOT NULL DEFAULT 3,
  max_internal_marks INT NOT NULL DEFAULT 25,
  max_external_marks INT NOT NULL DEFAULT 75,
  CONSTRAINT fk_course_dept FOREIGN KEY (dept_id) REFERENCES departments(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. Student Marks (Per student, course, semester, attempt)
CREATE TABLE IF NOT EXISTS student_marks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  semester_id INT NOT NULL,
  internal_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  external_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  total_marks DECIMAL(5,2) NOT NULL,
  grade_letter VARCHAR(5) NOT NULL,
  grade_point INT NOT NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  status ENUM('PASS', 'FAIL', 'ABSENT', 'MALPRACTICE') NOT NULL DEFAULT 'PASS',
  UNIQUE KEY uq_student_course_sem_attempt (student_id, course_id, semester_id, attempt_number),
  CONSTRAINT fk_mark_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_mark_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_mark_semester FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 8. Semester Result Summaries
CREATE TABLE IF NOT EXISTS result_semesters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  semester_id INT NOT NULL,
  sgpa DECIMAL(4,2) NOT NULL,
  cgpa DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  total_credits_earned INT NOT NULL DEFAULT 0,
  total_backlogs INT NOT NULL DEFAULT 0,
  result_status ENUM('CLEARED', 'BACKLOG') NOT NULL DEFAULT 'CLEARED',
  UNIQUE KEY uq_result_student_sem (student_id, semester_id),
  CONSTRAINT fk_res_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_res_semester FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 9. Upload / Audit Logs
CREATE TABLE IF NOT EXISTS upload_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uploaded_by INT NULL,
  file_name VARCHAR(255) NOT NULL,
  records_parsed INT NOT NULL DEFAULT 0,
  success_count INT NOT NULL DEFAULT 0,
  error_count INT NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_upload_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================================
-- Seed Data (Idempotent)
-- ============================================================================

INSERT IGNORE INTO departments (id, code, name) VALUES
  (1, 'CSE', 'B.Tech CSE (AI & Data Science)'),
  (2, 'IT', 'B.Tech Information Technology'),
  (3, 'ECE', 'B.Tech Electronics & Communication');

INSERT IGNORE INTO batches (id, regulation_year, start_year, end_year) VALUES
  (1, 'R23', 2023, 2027);

INSERT IGNORE INTO semesters (id, semester_num, label, academic_year) VALUES
  (1, 7, 'Semester 7 (2026–27)', '2026-27'),
  (2, 6, 'Semester 6 (2025–26)', '2025-26'),
  (3, 5, 'Semester 5 (2025–26)', '2025-26');

INSERT IGNORE INTO courses (id, dept_id, course_code, course_name, semester_num, credits, max_internal_marks, max_external_marks) VALUES
  (1, 1, 'CS701', 'Cloud Computing', 7, 4, 25, 75),
  (2, 1, 'CS702', 'Machine Learning', 7, 4, 25, 75),
  (3, 1, 'CS703', 'Cyber Security', 7, 3, 25, 75),
  (4, 1, 'CS704', 'Software Engg', 7, 3, 25, 75),
  (5, 1, 'CS705', 'Web Tech Lab', 7, 2, 25, 75);

-- Demo Users (admin@osras.com / admin1234, hod@osras.com / hod1234, faculty@osras.com / faculty1234, student@osras.com / student1234)
INSERT IGNORE INTO users (id, email, password_hash, full_name, role, is_active) VALUES
  (1, 'admin@osras.com', '$2a$10$9yLQNT0s1IRf0C0672vZTuYTHxjQrxN4q.s5ex3NWf3ziOFNPshxW', 'System Admin', 'ADMIN', TRUE),
  (2, 'hod@osras.com', '$2a$10$hJFGv5wTdHkzvUptLWkmEOW8P0GdoMoIH2.PjnEkih2c6SR4q7EZa', 'Dr. R. Kulkarni (HOD)', 'HOD', TRUE),
  (3, 'faculty@osras.com', '$2a$10$lWmKPOIBChslMZueOtIK4eVKQjmnxLPzi66oXYTAL47qtzdf.93Lu', 'Prof. S. Deshpande', 'FACULTY', TRUE),
  (4, 'student@osras.com', '$2a$10$S0pM9sg7byokuHKUnsaXfOPaF4QTgVRDqkHtziKgtY3DyVHCZW8E6', 'Aarav Sharma', 'STUDENT', TRUE);

-- Demo Students
INSERT IGNORE INTO students (id, user_id, dept_id, batch_id, roll_number, full_name, current_semester) VALUES
  (1, 4, 1, 1, '101', 'Aarav Sharma', 7),
  (2, NULL, 1, 1, '102', 'Bhavna Patel', 7),
  (3, NULL, 1, 1, '103', 'Chirag Verma', 7),
  (4, NULL, 1, 1, '104', 'Divya Nair', 7),
  (5, NULL, 1, 1, '105', 'Eshan Khan', 7),
  (6, NULL, 1, 1, '106', 'Farhan Ali', 7),
  (7, NULL, 1, 1, '107', 'Gauri Deshmukh', 7),
  (8, NULL, 1, 1, '108', 'Harsh Mehta', 7),
  (9, NULL, 1, 1, '109', 'Isha Singhania', 7),
  (10, NULL, 1, 1, '110', 'Jayesh Rathore', 7);

-- Demo Student Marks for Semester 7 (semester_id = 1)
INSERT IGNORE INTO student_marks (student_id, course_id, semester_id, internal_marks, external_marks, total_marks, grade_letter, grade_point, status) VALUES
  (1, 1, 1, 23, 69, 92, 'O', 10, 'PASS'), (1, 2, 1, 22, 66, 88, 'A+', 9, 'PASS'), (1, 3, 1, 24, 71, 95, 'O', 10, 'PASS'), (1, 4, 1, 21, 63, 84, 'A+', 9, 'PASS'), (1, 5, 1, 24, 72, 96, 'O', 10, 'PASS'),
  (2, 1, 1, 20, 58, 78, 'A', 8, 'PASS'),  (2, 2, 1, 21, 61, 82, 'A+', 9, 'PASS'), (2, 3, 1, 18, 52, 70, 'A', 8, 'PASS'),  (2, 4, 1, 19, 56, 75, 'A', 8, 'PASS'),  (2, 5, 1, 22, 66, 88, 'A+', 9, 'PASS'),
  (3, 1, 1, 10, 22, 32, 'F', 0, 'FAIL'),  (3, 2, 1, 9, 19, 28, 'F', 0, 'FAIL'),   (3, 3, 1, 15, 40, 55, 'B', 6, 'PASS'),  (3, 4, 1, 13, 32, 45, 'P', 5, 'PASS'),  (3, 5, 1, 16, 44, 60, 'B+', 7, 'PASS'),
  (4, 1, 1, 24, 70, 94, 'O', 10, 'PASS'), (4, 2, 1, 23, 68, 91, 'O', 10, 'PASS'), (4, 3, 1, 22, 67, 89, 'A+', 9, 'PASS'), (4, 4, 1, 24, 71, 95, 'O', 10, 'PASS'), (4, 5, 1, 25, 73, 98, 'O', 10, 'PASS'),
  (5, 1, 1, 16, 49, 65, 'B+', 7, 'PASS'), (5, 2, 1, 18, 54, 72, 'A', 8, 'PASS'),  (5, 3, 1, 17, 51, 68, 'B+', 7, 'PASS'), (5, 4, 1, 18, 52, 70, 'A', 8, 'PASS'),  (5, 5, 1, 19, 56, 75, 'A', 8, 'PASS'),
  (6, 1, 1, 12, 30, 42, 'P', 5, 'PASS'),  (6, 2, 1, 14, 36, 50, 'B', 6, 'PASS'),  (6, 3, 1, 13, 35, 48, 'P', 5, 'PASS'),  (6, 4, 1, 15, 40, 55, 'B', 6, 'PASS'),  (6, 5, 1, 16, 46, 62, 'B+', 7, 'PASS'),
  (7, 1, 1, 21, 64, 85, 'A+', 9, 'PASS'), (7, 2, 1, 22, 66, 88, 'A+', 9, 'PASS'), (7, 3, 1, 23, 67, 90, 'O', 10, 'PASS'), (7, 4, 1, 21, 61, 82, 'A+', 9, 'PASS'), (7, 5, 1, 23, 68, 91, 'O', 10, 'PASS'),
  (8, 1, 1, 11, 24, 35, 'F', 0, 'FAIL'),  (8, 2, 1, 16, 46, 62, 'B+', 7, 'PASS'), (8, 3, 1, 15, 43, 58, 'B', 6, 'PASS'),  (8, 4, 1, 13, 35, 48, 'P', 5, 'PASS'),  (8, 5, 1, 18, 52, 70, 'A', 8, 'PASS'),
  (9, 1, 1, 19, 55, 74, 'A', 8, 'PASS'),  (9, 2, 1, 20, 60, 80, 'A+', 9, 'PASS'), (9, 3, 1, 20, 58, 78, 'A', 8, 'PASS'),  (9, 4, 1, 21, 61, 82, 'A+', 9, 'PASS'), (9, 5, 1, 21, 64, 85, 'A+', 9, 'PASS'),
  (10, 1, 1, 22, 66, 88, 'A+', 9, 'PASS'),(10, 2, 1, 21, 64, 85, 'A+', 9, 'PASS'),(10, 3, 1, 23, 68, 91, 'O', 10, 'PASS'),(10, 4, 1, 22, 67, 89, 'A+', 9, 'PASS'),(10, 5, 1, 24, 70, 94, 'O', 10, 'PASS');

-- Demo Semester Summaries
INSERT IGNORE INTO result_semesters (student_id, semester_id, sgpa, cgpa, total_credits_earned, total_backlogs, result_status) VALUES
  (1, 1, 9.63, 9.63, 16, 0, 'CLEARED'),
  (2, 1, 8.38, 8.38, 16, 0, 'CLEARED'),
  (3, 1, 2.94, 2.94, 8,  2, 'BACKLOG'),
  (4, 1, 9.81, 9.81, 16, 0, 'CLEARED'),
  (5, 1, 7.56, 7.56, 16, 0, 'CLEARED'),
  (6, 1, 5.69, 5.69, 16, 0, 'CLEARED'),
  (7, 1, 9.31, 9.31, 16, 0, 'CLEARED'),
  (8, 1, 4.75, 4.75, 12, 1, 'BACKLOG'),
  (9, 1, 8.56, 8.56, 16, 0, 'CLEARED'),
  (10, 1, 9.31, 9.31, 16, 0, 'CLEARED');
