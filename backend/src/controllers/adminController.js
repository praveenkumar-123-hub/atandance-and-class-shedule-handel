const User = require('../models/User');
const Subject = require('../models/Subject');
const Batch = require('../models/Batch');
const Schedule = require('../models/Schedule');
const Attendance = require('../models/Attendance');

exports.createSchedule = async (req, res) => {
  try {
    const { batchId, subject, teacher, type, date, startTime, endTime, group } = req.body;
    const scheduleDate = new Date(date);
    scheduleDate.setHours(0,0,0,0);

    // Collision Check: Find all schedules for this batch on this day
    const existingSchedules = await Schedule.find({
      batch: batchId,
      date: scheduleDate
    }).populate('subject', 'name');

    const isOverlapping = (s1Start, s1End, s2Start, s2End) => {
      return s1Start < s2End && s1End > s2Start;
    };

    const newStart = startTime;
    const newEnd = endTime;
    const targetGroup = group || 'All';

    for (const existing of existingSchedules) {
      if (isOverlapping(newStart, newEnd, existing.startTime, existing.endTime)) {
        return res.status(400).json({ 
          message: `Time Conflict: This batch already has a session (${existing.startTime} - ${existing.endTime}) for ${existing.subject?.name || 'another subject'}.` 
        });
      }
    }

    const schedule = new Schedule({
      batch: batchId,
      subject,
      teacher,
      type: type || 'Theory',
      date: scheduleDate,
      startTime,
      endTime,
      group: targetGroup
    });
    await schedule.save();
    res.status(201).json(schedule);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBatchSchedule = async (req, res) => {
  try {
    const { batchId } = req.params;
    const schedule = await Schedule.find({ batch: batchId })
      .populate('subject')
      .populate('teacher', 'name');
    res.json(schedule);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    await Schedule.findByIdAndDelete(id);
    res.json({ message: 'Schedule deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } }).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const user = new User({ name, email, password, role });
    await user.save();
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Subject Management
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find();
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, code, supportedTypes } = req.body;
    const subject = new Subject({ 
      name, 
      code, 
      supportedTypes: supportedTypes || ['Theory'] 
    });
    await subject.save();
    res.status(201).json(subject);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, supportedTypes, theoryTopics, practicalList } = req.body;
    const subject = await Subject.findByIdAndUpdate(id, {
      name, code, supportedTypes, theoryTopics, practicalList
    }, { new: true });
    res.json(subject);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 1. Remove from all batches' assignments
    await Batch.updateMany(
      {},
      { $pull: { assignments: { subject: id } } }
    );

    // 2. Delete associated schedules
    await Schedule.deleteMany({ subject: id });

    // 3. Delete associated attendance
    await Attendance.deleteMany({ subject: id });

    // 4. Delete the subject itself
    await Subject.findByIdAndDelete(id);

    res.json({ message: 'Subject and all associated assignments, schedules, and attendance records deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch Management
exports.getBatches = async (req, res) => {
  try {
    const batches = await Batch.find()
      .populate('students', 'name email')
      .populate('groups.students', 'name email')
      .populate('assignments.subject', 'name code')
      .populate('assignments.teacher', 'name email');
    res.json(batches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createBatch = async (req, res) => {
  try {
    const { name, students } = req.body;
    const batch = new Batch({ name, students, assignments: [] });
    await batch.save();
    res.status(201).json(batch);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteBatch = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if batch exists
    const batch = await Batch.findById(id);
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found' });
    }

    // Delete associated schedules
    await Schedule.deleteMany({ batch: id });

    // Delete associated attendance records
    await Attendance.deleteMany({ batch: id });

    // Delete the batch
    await Batch.findByIdAndDelete(id);

    res.json({ message: 'Batch and all associated data (schedules, attendance) deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, students, groups, assignments } = req.body;
    const batch = await Batch.findByIdAndUpdate(id, { name, students, groups, assignments }, { new: true })
      .populate('students', 'name email')
      .populate('groups.students', 'name email')
      .populate('assignments.subject', 'name code')
      .populate('assignments.teacher', 'name email');
    res.json(batch);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addStudentsToBatch = async (req, res) => {
  try {
    const { batchId, studentIds } = req.body;
    const batch = await Batch.findById(batchId);
    if (!batch) return res.status(404).json({ message: 'Batch not found' });

    // Add new student IDs while avoiding duplicates
    const currentStudents = batch.students.map(id => id.toString());
    studentIds.forEach(id => {
      if (!currentStudents.includes(id)) {
        batch.students.push(id);
      }
    });

    await batch.save();
    const updatedBatch = await Batch.findById(batchId)
      .populate('students', 'name email')
      .populate('groups.students', 'name email')
      .populate('assignments.subject', 'name code')
      .populate('assignments.teacher', 'name email');
    res.json(updatedBatch);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addAssignmentToBatch = async (req, res) => {
  try {
    const { batchId, subject, teacher, type } = req.body;
    const batch = await Batch.findById(batchId);
    if (!batch) return res.status(404).json({ message: 'Batch not found' });

    batch.assignments.push({ subject, teacher, type: type || 'Theory' });
    await batch.save();
    const updatedBatch = await Batch.findById(batchId)
      .populate('students', 'name email')
      .populate('groups.students', 'name email')
      .populate('assignments.subject', 'name code')
      .populate('assignments.teacher', 'name email');
    res.json(updatedBatch);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.removeAssignmentFromBatch = async (req, res) => {
  try {
    const { batchId, subjectId } = req.body;
    const batch = await Batch.findById(batchId);
    if (!batch) return res.status(404).json({ message: 'Batch not found' });

    // Delete schedules matching this batch and subject
    await Schedule.deleteMany({
      batch: batchId,
      subject: subjectId
    });

    batch.assignments = batch.assignments.filter(a => a.subject.toString() !== subjectId);
    await batch.save();

    // Populate and return updated batch
    const updatedBatch = await Batch.findById(batchId)
      .populate('students', 'name email')
      .populate('assignments.subject', 'name code')
      .populate('assignments.teacher', 'name email');
      
    res.json(updatedBatch);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.syncSubjectAssignments = async (req, res) => {
  try {
    const { batchId, subjectId, assignments } = req.body; // assignments: [{ type, teacher }]
    const batch = await Batch.findById(batchId);
    if (!batch) return res.status(404).json({ message: 'Batch not found' });

    // 1. Remove existing assignments for this subject
    const existingAssignments = batch.assignments.filter(a => a.subject.toString() === subjectId);
    for (const oldAsgn of existingAssignments) {
       // Optional: Clean up schedules if they are being disabled
       const isStillEnabled = assignments.some(newAsgn => newAsgn.type === oldAsgn.type);
       if (!isStillEnabled) {
          await Schedule.deleteMany({ batch: batchId, subject: subjectId, type: oldAsgn.type });
       }
    }
    
    batch.assignments = batch.assignments.filter(a => a.subject.toString() !== subjectId);

    // 2. Add new ones
    assignments.forEach(asgn => {
      batch.assignments.push({ subject: subjectId, teacher: asgn.teacher, type: asgn.type });
    });

    await batch.save();

    const updatedBatch = await Batch.findById(batchId)
      .populate('students', 'name email')
      .populate('assignments.subject', 'name code')
      .populate('assignments.teacher', 'name email');

    res.json(updatedBatch);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};