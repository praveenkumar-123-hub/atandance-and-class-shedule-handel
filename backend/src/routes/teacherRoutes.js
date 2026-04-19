const express = require('express');
const { getTeacherAssignments, getBatchStudents, submitAttendance, getTeacherDashboard, getAttendance } = require('../controllers/teacherController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.use(authorize(['teacher']));

router.get('/assignments', getTeacherAssignments);
router.get('/dashboard', getTeacherDashboard);
router.get('/batch/:batchId/students', getBatchStudents);
router.post('/attendance', submitAttendance);
router.get('/attendance/fetch', getAttendance);

module.exports = router;