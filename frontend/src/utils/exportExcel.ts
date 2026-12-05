import * as XLSX from 'xlsx';
import type { StudentResult } from '../types';

export interface NaacSummary {
  semesterLabel: string;
  appeared: number;
  passed: number;
  failed: number;
  passPercentage: number;
  distinction: number;
  firstClass: number;
  secondClass: number;
  passClass: number;
}

export interface NbaCourseAttainment {
  courseCode: string;
  courseName: string;
  appeared: number;
  passed: number;
  passRate: number;
  meanMarks: number;
  attainmentLevel: 'Level 3' | 'Level 2' | 'Level 1' | 'Level 0';
}

export function computeNaacSummary(
  students: StudentResult[],
  semesterLabel: string
): NaacSummary {
  const appeared = students.length;
  const passedList = students.filter((s) => s.status === 'PASS');
  const passed = passedList.length;
  const failed = appeared - passed;
  const passPercentage =
    appeared > 0 ? Number(((passed / appeared) * 100).toFixed(1)) : 0;

  let distinction = 0;
  let firstClass = 0;
  let secondClass = 0;
  let passClass = 0;

  for (const s of passedList) {
    if (s.percentage >= 75) distinction += 1;
    else if (s.percentage >= 60) firstClass += 1;
    else if (s.percentage >= 50) secondClass += 1;
    else passClass += 1;
  }

  return {
    semesterLabel,
    appeared,
    passed,
    failed,
    passPercentage,
    distinction,
    firstClass,
    secondClass,
    passClass,
  };
}

export function computeNbaAttainment(students: StudentResult[]): NbaCourseAttainment[] {
  const courseMap = new Map<
    string,
    { code: string; name: string; appeared: number; passed: number; totalMarks: number }
  >();

  for (const st of students) {
    for (const sub of st.subjects) {
      const key = sub.subjectName;
      if (!courseMap.has(key)) {
        courseMap.set(key, {
          code: sub.courseCode || '—',
          name: sub.subjectName,
          appeared: 0,
          passed: 0,
          totalMarks: 0,
        });
      }
      const entry = courseMap.get(key)!;
      entry.appeared += 1;
      if (sub.passed) entry.passed += 1;
      entry.totalMarks += sub.marks;
    }
  }

  return Array.from(courseMap.values()).map((c) => {
    const passRate = c.appeared > 0 ? Number(((c.passed / c.appeared) * 100).toFixed(1)) : 0;
    const meanMarks = c.appeared > 0 ? Number((c.totalMarks / c.appeared).toFixed(1)) : 0;
    let attainmentLevel: NbaCourseAttainment['attainmentLevel'] = 'Level 0';
    if (passRate >= 70 && meanMarks >= 65) attainmentLevel = 'Level 3';
    else if (passRate >= 60) attainmentLevel = 'Level 2';
    else if (passRate >= 50) attainmentLevel = 'Level 1';

    return {
      courseCode: c.code,
      courseName: c.name,
      appeared: c.appeared,
      passed: c.passed,
      passRate,
      meanMarks,
      attainmentLevel,
    };
  });
}

export function exportAccreditationWorkbook(
  students: StudentResult[],
  semesterLabel: string,
  filename = 'osras_accreditation_report.xlsx'
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Student Ledger
  const ledgerRows = students.map((s) => ({
    Rank: s.rank ?? '',
    'Roll Number': s.rollNumber,
    'Student Name': s.name,
    'Total Marks': s.totalMarks,
    'Max Marks': s.maxTotalMarks,
    'Percentage (%)': s.percentage,
    SGPA: s.sgpa,
    CGPA: s.cgpa ?? s.sgpa,
    Status: s.status,
    Backlogs: s.failedSubjectsCount,
    'At-Risk': s.isAtRisk ? 'YES' : 'NO',
  }));
  const wsLedger = XLSX.utils.json_to_sheet(ledgerRows);
  XLSX.utils.book_append_sheet(wb, wsLedger, 'Student Ledger');

  // Sheet 2: NAAC Criteria 2.6
  const naac = computeNaacSummary(students, semesterLabel);
  const wsNaac = XLSX.utils.json_to_sheet([
    {
      Semester: naac.semesterLabel,
      'Students Appeared': naac.appeared,
      'Students Passed': naac.passed,
      'Students Failed': naac.failed,
      'Pass Percentage (%)': naac.passPercentage,
      'Distinction (>=75%)': naac.distinction,
      'First Class (60-74%)': naac.firstClass,
      'Second Class (50-59%)': naac.secondClass,
      'Pass Class (<50%)': naac.passClass,
    },
  ]);
  XLSX.utils.book_append_sheet(wb, wsNaac, 'NAAC Criteria 2.6');

  // Sheet 3: NBA CO Attainment
  const nbaRows = computeNbaAttainment(students).map((c) => ({
    'Course Code': c.courseCode,
    'Course Name': c.courseName,
    Appeared: c.appeared,
    Passed: c.passed,
    'Pass Rate (%)': c.passRate,
    'Mean Marks': c.meanMarks,
    'Attainment Level': c.attainmentLevel,
  }));
  const wsNba = XLSX.utils.json_to_sheet(nbaRows);
  XLSX.utils.book_append_sheet(wb, wsNba, 'NBA CO Attainment');

  XLSX.writeFile(wb, filename);
}
