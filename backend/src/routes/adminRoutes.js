const express = require('express');
const {
  getUsers, createUser, getSubjects, createSubject, updateSubject, deleteSubject, getBatches, createBatch, deleteBatch,
  addAssignmentToBatch, addStudentsToBatch, removeAssignmentFromBatch, syncSubjectAssignments, updateBatch,
  createSchedule, getBatchSchedule, deleteSchedule
} = require('../controllers/adminController');const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/users', authorize(['admin']), getUsers);
router.post('/users', authorize(['admin']), createUser);
router.get('/subjects', authorize(['admin']), getSubjects);
router.post('/subjects', authorize(['admin']), createSubject);
router.put('/subjects/:id', authorize(['admin']), updateSubject);
router.delete('/subjects/:id', authorize(['admin']), deleteSubject);
router.get('/batches', authorize(['admin']), getBatches);
router.post('/batches', authorize(['admin']), createBatch);
router.put('/batches/:id', authorize(['admin']), updateBatch);
router.delete('/batches/:id', authorize(['admin']), deleteBatch);
router.post('/assign-subject', authorize(['admin']), addAssignmentToBatch);
router.post('/add-students', authorize(['admin']), addStudentsToBatch);
router.post('/remove-assignment', authorize(['admin']), removeAssignmentFromBatch);
router.post('/sync-subject-assignments', authorize(['admin']), syncSubjectAssignments);

// Schedule Routes
router.post('/schedule', authorize(['admin']), createSchedule);
router.get('/schedule/:batchId', authorize(['admin', 'teacher']), getBatchSchedule);
router.delete('/schedule/:id', authorize(['admin']), deleteSchedule);

module.exports = router;