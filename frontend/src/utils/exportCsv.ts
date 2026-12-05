import { StudentResult } from '../types';

export function exportStudentsToCsv(
  students: StudentResult[],
  filename = 'student_result_analysis.csv'
): void {
  const headers = ['Rank', 'Roll No', 'Name', 'Total Marks', 'Percentage', 'SGPA', 'CGPA', 'Status', 'At-Risk'];
  const rows = students.map((s) => [
    s.rank ?? '',
    s.rollNumber,
    `"${s.name}"`,
    s.totalMarks,
    s.percentage,
    s.sgpa,
    s.cgpa ?? s.sgpa,
    s.status,
    s.isAtRisk ? 'YES' : 'NO',
  ]);
  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
