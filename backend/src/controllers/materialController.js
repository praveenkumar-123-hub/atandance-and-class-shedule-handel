const StudyMaterial = require('../models/StudyMaterial');
const path = require('path');
const fs = require('fs');

exports.uploadMaterial = async (req, res) => {
  try {
    const { title, subjectId, batchId } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    const material = new StudyMaterial({
      title,
      fileName: req.file.originalname,
      fileUrl: req.file.path,
      subject: subjectId,
      batch: batchId,
      teacher: req.user.id
    });

    await material.save();
    res.status(201).json(material);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTeacherMaterials = async (req, res) => {
  try {
    const materials = await StudyMaterial.find({ teacher: req.user.id })
      .populate('subject', 'name')
      .populate('batch', 'name');
    res.json(materials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStudentMaterials = async (req, res) => {
  try {
    const { batchId } = req.query;
    const materials = await StudyMaterial.find({ batch: batchId })
      .populate('subject', 'name')
      .populate('teacher', 'name');
    res.json(materials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteMaterial = async (req, res) => {
  try {
    const material = await StudyMaterial.findOne({ _id: req.params.id, teacher: req.user.id });
    if (!material) {
      return res.status(404).json({ message: 'Material not found' });
    }

    // Delete file from filesystem
    if (fs.existsSync(material.fileUrl)) {
      fs.unlinkSync(material.fileUrl);
    }

    await StudyMaterial.findByIdAndDelete(req.params.id);
    res.json({ message: 'Material deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};