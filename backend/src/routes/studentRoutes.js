const express = require('express');
const { getStudentAttendance, getAvailableBatches, chooseBatch, getStudentSchedule } = require('../controllers/studentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.use(authorize(['student']));

router.get('/attendance', getStudentAttendance);
router.get('/batches', getAvailableBatches);
router.post('/choose-batch', chooseBatch);
router.get('/schedule', getStudentSchedule);

module.exports = router;