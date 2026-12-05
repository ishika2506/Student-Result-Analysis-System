import { Router } from 'express';
import { authenticate, authorize } from '../../core/authMiddleware.js';
import { getStudentsWithMarks } from '../../services/resultService.js';

const router = Router();

router.get('/overview', authenticate, authorize('ADMIN', 'HOD', 'FACULTY'), async (req, res, next) => {
  try {
    const semesterId = Number(req.query.semesterId || 1);
    const deptId = req.query.deptId ? Number(req.query.deptId) : null;
    const students = await getStudentsWithMarks(semesterId, deptId);
    const totalStudents = students.length;
    const passedStudents = students.filter((s) => s.status === 'PASS').length;
    const failedStudents = totalStudents - passedStudents;
    const passPercentage =
      totalStudents > 0 ? Number(((passedStudents / totalStudents) * 100).toFixed(1)) : 0;
    const averagePercentage =
      totalStudents > 0
        ? Number(
            (students.reduce((sum, s) => sum + s.percentage, 0) / totalStudents).toFixed(1)
          )
        : 0;
    const averageSgpa =
      totalStudents > 0
        ? Number((students.reduce((sum, s) => sum + s.sgpa, 0) / totalStudents).toFixed(2))
        : 0;

    const atRiskStudents = students.filter((s) => s.isAtRisk);

    return res.json({
      totalStudents,
      passedStudents,
      failedStudents,
      passPercentage,
      averagePercentage,
      averageSgpa,
      atRiskCount: atRiskStudents.length,
      atRiskStudents,
      toppers: students.slice(0, 3),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
