const express = require('express');
const multer = require('multer');
const path = require('path');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { 
  uploadMaterial, 
  getTeacherMaterials, 
  getStudentMaterials, 
  deleteMaterial 
} = require('../controllers/materialController');

const router = express.Router();

// Multer Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDFs are allowed'), false);
    }
  }
});

router.post('/upload', authenticate, authorize(['teacher']), upload.single('file'), uploadMaterial);
router.get('/teacher', authenticate, authorize(['teacher']), getTeacherMaterials);
router.get('/student', authenticate, authorize(['student']), getStudentMaterials);
router.delete('/:id', authenticate, authorize(['teacher']), deleteMaterial);

module.exports = router;