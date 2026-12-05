export interface SubjectMark {
  courseCode?: string;
  subjectName: string;
  credits?: number;
  internalMarks?: number;
  externalMarks?: number;
  marks: number;
  maxMarks: number;
  grade: string;
  gradePoint?: number;
  passed: boolean;
  examStatus?: 'PASS' | 'FAIL' | 'ABSENT' | 'MALPRACTICE';
}

export interface StudentResult {
  rollNumber: string;
  name: string;
  subjects: SubjectMark[];
  totalMarks: number;
  maxTotalMarks: number;
  percentage: number;
  sgpa: number;
  cgpa?: number;
  previousSgpa?: number | null;
  status: 'PASS' | 'FAIL';
  failedSubjectsCount: number;
  isAtRisk?: boolean;
  atRiskReasons?: string[];
  rank?: number;
}

export type UserRole = 'ADMIN' | 'HOD' | 'FACULTY' | 'STUDENT';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

export interface SemesterOption {
  id: number;
  semesterNum: number;
  label: string;
  academicYear: string;
}

export interface ClassSummary {
  totalStudents: number;
  passedStudents: number;
  failedStudents: number;
  passPercentage: number;
  classAveragePercentage: number;
  highestPercentage: number;
  lowestPercentage: number;
}
