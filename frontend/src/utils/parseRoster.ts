import * as XLSX from 'xlsx';
import type { StudentResult, SubjectMark } from '../types';

export interface ValidationResult {
  students: StudentResult[];
  subjectHeaders: string[];
  columnCount: number;
  format: 'wide' | 'long';
  errors: string[];
  warnings: string[];
}

const SPECIAL_CODES: Record<
  string,
  { grade: string; examStatus: 'ABSENT' | 'MALPRACTICE' | 'FAIL' }
> = {
  AB: { grade: 'AB', examStatus: 'ABSENT' },
  ABSENT: { grade: 'AB', examStatus: 'ABSENT' },
  MP: { grade: 'MP', examStatus: 'MALPRACTICE' },
  MALPRACTICE: { grade: 'MP', examStatus: 'MALPRACTICE' },
  WH: { grade: 'WH', examStatus: 'FAIL' },
  RA: { grade: 'RA', examStatus: 'FAIL' },
};

function computeGradeFromMarks(marks: number): {
  grade: string;
  gradePoint: number;
  passed: boolean;
} {
  if (marks >= 90) return { grade: 'O', gradePoint: 10, passed: true };
  if (marks >= 80) return { grade: 'A+', gradePoint: 9, passed: true };
  if (marks >= 70) return { grade: 'A', gradePoint: 8, passed: true };
  if (marks >= 60) return { grade: 'B+', gradePoint: 7, passed: true };
  if (marks >= 50) return { grade: 'B', gradePoint: 6, passed: true };
  if (marks >= 40) return { grade: 'P', gradePoint: 5, passed: true };
  return { grade: 'F', gradePoint: 0, passed: false };
}

function parseCsvRows(content: string): string[][] {
  const rows: string[][] = [];
  const lines = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  for (const line of lines) {
    if (!line.trim()) {
      rows.push([]);
      continue;
    }
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }
  return rows;
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const c of candidates) {
    const idx = headers.indexOf(c);
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseLongFormat(rows: string[][], headers: string[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const rollIdx = findColumnIndex(headers, ['roll_number', 'roll_no', 'rollno', 'roll']);
  const nameIdx = findColumnIndex(headers, ['student_name', 'full_name', 'name']);
  const codeIdx = findColumnIndex(headers, ['course_code', 'subject_code', 'code']);
  const courseIdx = findColumnIndex(headers, ['course_name', 'subject_name', 'subject']);
  const creditsIdx = findColumnIndex(headers, ['credits', 'credit']);
  const internalIdx = findColumnIndex(headers, ['internal_marks', 'internal', 'ia']);
  const externalIdx = findColumnIndex(headers, ['external_marks', 'external', 'ese']);
  const totalIdx = findColumnIndex(headers, ['total_marks', 'marks', 'total', 'score']);
  const gradeIdx = findColumnIndex(headers, ['grade', 'grade_letter']);
  const gpIdx = findColumnIndex(headers, ['grade_point', 'gradepoint', 'gp']);
  const statusIdx = findColumnIndex(headers, ['status', 'result']);

  if (rollIdx === -1 || nameIdx === -1 || courseIdx === -1) {
    errors.push(
      'Long-format roster must include roll_number, student_name, and course_name columns.'
    );
    return {
      students: [],
      subjectHeaders: [],
      columnCount: headers.length,
      format: 'long',
      errors,
      warnings,
    };
  }

  const studentMap = new Map<string, { rollNumber: string; name: string; subjects: SubjectMark[] }>();
  const subjectSet = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const parts = rows[i];
    if (!parts || parts.length === 0 || parts.every((p) => !p)) {
      continue;
    }

    const rollNumber = parts[rollIdx] ?? '';
    const name = parts[nameIdx] ?? '';
    const subjectName = parts[courseIdx] ?? '';

    if (!rollNumber || !name || !subjectName) {
      errors.push(`Row ${i + 1}: roll_number, student_name, and course_name are required.`);
      continue;
    }

    subjectSet.add(subjectName);
    const courseCode = codeIdx !== -1 ? parts[codeIdx] || undefined : undefined;
    const credits =
      creditsIdx !== -1 && parts[creditsIdx] ? parseFloat(parts[creditsIdx]) || 3 : 3;

    const rawTotal = totalIdx !== -1 ? (parts[totalIdx] ?? '').toUpperCase() : '';
    const rawStatus = statusIdx !== -1 ? (parts[statusIdx] ?? '').toUpperCase() : '';
    const special = SPECIAL_CODES[rawTotal] || SPECIAL_CODES[rawStatus];

    let marks = 0;
    let internalMarks: number | undefined;
    let externalMarks: number | undefined;
    let grade = 'F';
    let gradePoint = 0;
    let passed = false;
    let examStatus: 'PASS' | 'FAIL' | 'ABSENT' | 'MALPRACTICE' = 'FAIL';

    if (special) {
      grade = special.grade;
      examStatus = special.examStatus;
      passed = false;
      marks = 0;
      gradePoint = 0;
    } else {
      if (internalIdx !== -1 && parts[internalIdx] !== undefined && parts[internalIdx] !== '') {
        const parsedInt = parseFloat(parts[internalIdx]);
        if (!isNaN(parsedInt)) internalMarks = parsedInt;
      }
      if (externalIdx !== -1 && parts[externalIdx] !== undefined && parts[externalIdx] !== '') {
        const parsedExt = parseFloat(parts[externalIdx]);
        if (!isNaN(parsedExt)) externalMarks = parsedExt;
      }

      if (totalIdx !== -1 && parts[totalIdx] !== undefined && parts[totalIdx] !== '') {
        const parsedTotal = parseFloat(parts[totalIdx]);
        if (isNaN(parsedTotal)) {
          errors.push(`Row ${i + 1} (${rollNumber}): "${parts[totalIdx]}" is not a valid mark.`);
          continue;
        }
        marks = parsedTotal;
      } else if (internalMarks !== undefined || externalMarks !== undefined) {
        marks = (internalMarks ?? 0) + (externalMarks ?? 0);
      } else {
        errors.push(`Row ${i + 1} (${rollNumber}): Missing marks for ${subjectName}.`);
        continue;
      }

      if (marks < 0 || marks > 100) {
        errors.push(`Row ${i + 1} (${rollNumber}): Mark ${marks} in ${subjectName} is outside 0–100.`);
      }

      const computed = computeGradeFromMarks(marks);
      grade = gradeIdx !== -1 && parts[gradeIdx] ? parts[gradeIdx] : computed.grade;
      gradePoint =
        gpIdx !== -1 && parts[gpIdx] !== undefined && parts[gpIdx] !== '' && !isNaN(parseFloat(parts[gpIdx]))
          ? parseFloat(parts[gpIdx])
          : computed.gradePoint;
      passed = rawStatus ? rawStatus === 'PASS' : computed.passed;
      examStatus = passed ? 'PASS' : 'FAIL';
    }

    if (!studentMap.has(rollNumber)) {
      studentMap.set(rollNumber, { rollNumber, name, subjects: [] });
    }
    studentMap.get(rollNumber)!.subjects.push({
      courseCode,
      subjectName,
      credits,
      internalMarks,
      externalMarks,
      marks,
      maxMarks: 100,
      grade,
      gradePoint,
      passed,
      examStatus,
    });
  }

  const parsedStudents: StudentResult[] = Array.from(studentMap.values()).map((entry) => {
    const totalMarks = entry.subjects.reduce((acc, s) => acc + s.marks, 0);
    const maxTotalMarks = entry.subjects.reduce((acc, s) => acc + s.maxMarks, 0);
    const percentage =
      maxTotalMarks > 0 ? parseFloat(((totalMarks / maxTotalMarks) * 100).toFixed(2)) : 0;
    const failedSubjectsCount = entry.subjects.filter((s) => !s.passed).length;
    const totalCredits = entry.subjects.reduce((acc, s) => acc + (s.credits ?? 3), 0);
    const weightedPoints = entry.subjects.reduce(
      (acc, s) => acc + (s.credits ?? 3) * (s.gradePoint ?? 0),
      0
    );
    const sgpa = totalCredits > 0 ? parseFloat((weightedPoints / totalCredits).toFixed(2)) : 0;

    return {
      rollNumber: entry.rollNumber,
      name: entry.name,
      subjects: entry.subjects,
      totalMarks,
      maxTotalMarks,
      percentage,
      sgpa,
      status: failedSubjectsCount === 0 ? 'PASS' : 'FAIL',
      failedSubjectsCount,
    };
  });

  parsedStudents.sort((a, b) => b.totalMarks - a.totalMarks);
  parsedStudents.forEach((st, idx) => {
    st.rank = idx + 1;
  });

  const backlogCount = parsedStudents.filter((s) => s.status === 'FAIL').length;
  if (backlogCount > 0) {
    warnings.push(`${backlogCount} student(s) have one or more failed/absent subjects (BACKLOG).`);
  }

  return {
    students: parsedStudents,
    subjectHeaders: Array.from(subjectSet),
    columnCount: headers.length,
    format: 'long',
    errors,
    warnings,
  };
}

function parseWideFormat(rows: string[][], rawHeaders: string[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const subjectNames = rawHeaders.slice(2);

  if (rawHeaders.length < 3 || subjectNames.some((h) => h.length === 0)) {
    errors.push(
      'Header row must include RollNo, Name, and at least one named subject column.'
    );
  }

  const parsedStudents: StudentResult[] = [];
  const seenRolls = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const parts = rows[i];
    if (!parts || parts.length === 0 || parts.every((p) => !p)) {
      warnings.push(`Row ${i + 1}: Empty line skipped.`);
      continue;
    }

    if (parts.length < 3) {
      errors.push(`Row ${i + 1}: Expected at least 3 columns (RollNo, Name, Marks).`);
      continue;
    }

    const rollNumber = parts[0];
    const name = parts[1];
    if (!rollNumber || !name) {
      errors.push(`Row ${i + 1}: Roll number and student name are required.`);
      continue;
    }

    if (seenRolls.has(rollNumber.toLowerCase())) {
      warnings.push(`Row ${i + 1}: Duplicate roll number "${rollNumber}" detected.`);
    }
    seenRolls.add(rollNumber.toLowerCase());

    const rawMarks = parts.slice(2);
    if (rawMarks.length !== subjectNames.length) {
      warnings.push(
        `Row ${i + 1} (${rollNumber}): Found ${rawMarks.length} mark values for ${subjectNames.length} subject columns.`
      );
    }

    const subjects: SubjectMark[] = rawMarks.map((rawVal, idx) => {
      const colLabel = subjectNames[idx] || `Subject ${idx + 1}`;
      const upper = rawVal.trim().toUpperCase();
      const special = SPECIAL_CODES[upper];
      if (special) {
        return {
          subjectName: colLabel,
          credits: 3,
          marks: 0,
          maxMarks: 100,
          grade: special.grade,
          gradePoint: 0,
          passed: false,
          examStatus: special.examStatus,
        };
      }

      const num = parseFloat(rawVal);
      if (isNaN(num)) {
        errors.push(`Row ${i + 1} (${rollNumber}): "${rawVal}" in ${colLabel} is not numeric or a valid exam code (AB/MP/WH/RA).`);
        return {
          subjectName: colLabel,
          credits: 3,
          marks: 0,
          maxMarks: 100,
          grade: 'F',
          gradePoint: 0,
          passed: false,
          examStatus: 'FAIL',
        };
      }
      if (num < 0 || num > 100) {
        errors.push(`Row ${i + 1} (${rollNumber}): Mark ${num} in ${colLabel} is outside valid 0–100 range.`);
      }

      const computed = computeGradeFromMarks(num);
      return {
        subjectName: colLabel,
        credits: 3,
        marks: num,
        maxMarks: 100,
        grade: computed.grade,
        gradePoint: computed.gradePoint,
        passed: computed.passed,
        examStatus: computed.passed ? 'PASS' : 'FAIL',
      };
    });

    const totalMarks = subjects.reduce((acc, s) => acc + s.marks, 0);
    const maxTotalMarks = subjects.length * 100;
    const percentage = maxTotalMarks > 0 ? parseFloat(((totalMarks / maxTotalMarks) * 100).toFixed(2)) : 0;
    const failedSubjectsCount = subjects.filter((s) => !s.passed).length;
    const totalCredits = subjects.length * 3;
    const weightedPoints = subjects.reduce((acc, s) => acc + 3 * (s.gradePoint ?? 0), 0);
    const sgpa = totalCredits > 0 ? parseFloat((weightedPoints / totalCredits).toFixed(2)) : 0;

    parsedStudents.push({
      rollNumber,
      name,
      subjects,
      totalMarks,
      maxTotalMarks,
      percentage,
      sgpa,
      status: failedSubjectsCount === 0 ? 'PASS' : 'FAIL',
      failedSubjectsCount,
    });
  }

  parsedStudents.sort((a, b) => b.totalMarks - a.totalMarks);
  parsedStudents.forEach((st, idx) => {
    st.rank = idx + 1;
  });

  if (parsedStudents.length === 0 && errors.length === 0) {
    errors.push('Could not parse any valid student rows.');
  }

  const backlogStudentsCount = parsedStudents.filter((s) => s.status === 'FAIL').length;
  if (backlogStudentsCount > 0) {
    warnings.push(
      `${backlogStudentsCount} student(s) scored below 40 or had AB/MP/RA in one or more subjects and will be flagged as BACKLOG.`
    );
  }

  return {
    students: parsedStudents,
    subjectHeaders: subjectNames,
    columnCount: rawHeaders.length,
    format: 'wide',
    errors,
    warnings,
  };
}

export function analyzeRows(rows: string[][]): ValidationResult {
  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmptyRows.length < 2) {
    return {
      students: [],
      subjectHeaders: [],
      columnCount: 0,
      format: 'wide',
      errors: ['The file must contain at least a header row and 1 student record.'],
      warnings: [],
    };
  }

  const rawHeaders = nonEmptyRows[0].map((h) => h.trim());
  const normalizedHeaders = rawHeaders.map(normalizeHeader);
  const isLongFormat =
    findColumnIndex(normalizedHeaders, ['course_name', 'subject_name', 'course_code']) !== -1;

  return isLongFormat
    ? parseLongFormat(nonEmptyRows, normalizedHeaders)
    : parseWideFormat(nonEmptyRows, rawHeaders);
}

export function analyzeCsvText(content: string): ValidationResult {
  if (!content.trim()) {
    return {
      students: [],
      subjectHeaders: [],
      columnCount: 0,
      format: 'wide',
      errors: ['The CSV must contain at least a header row and 1 student record.'],
      warnings: [],
    };
  }
  return analyzeRows(parseCsvRows(content));
}

export function analyzeExcelBuffer(buffer: ArrayBuffer): ValidationResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      students: [],
      subjectHeaders: [],
      columnCount: 0,
      format: 'wide',
      errors: ['The Excel workbook contains no sheets.'],
      warnings: [],
    };
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  });
  const stringRows = rawMatrix.map((row) =>
    Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
  );
  return analyzeRows(stringRows);
}
