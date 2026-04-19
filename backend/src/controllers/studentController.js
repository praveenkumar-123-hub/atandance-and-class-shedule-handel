const Attendance = require('../models/Attendance');
const Batch = require('../models/Batch');
const Schedule = require('../models/Schedule');

// Fetch detailed date-wise attendance records for the logged-in student
exports.getStudentAttendance = async (req, res) => {
  try {
    const studentId = req.user.id;
    // Find batch where student is enrolled
    const batch = await Batch.findOne({ students: studentId })
      .populate('assignments.subject', 'name code supportedTypes')
      .populate('assignments.teacher', 'name')
      .populate('groups.students'); // Populate groups

    if (!batch) {
      return res.status(404).json({ message: 'Student is not assigned to any batch' });
    }

    // Find student's group
    const studentGroup = (batch.groups || []).find(g => 
      (g.students || []).some(s => {
        const sId = s._id ? s._id.toString() : s.toString();
        return sId === studentId.toString();
      })
    )?.name || 'All';

    const attendance = await Attendance.find({ student: studentId })
      .populate('subject', 'name code')
      .populate('teacher', 'name')
      .sort({ date: -1 });

    const schedules = await Schedule.find({ 
      batch: batch._id,
      $or: [
        { group: 'All' },
        { group: studentGroup }
      ]
    })
      .populate('subject', 'name code')
      .populate('teacher', 'name email')
      .sort({ date: 1, startTime: 1 });

    // Grouping by subject for the new UI
    const subjectsData = (batch.assignments || []).map(asgn => {
      const subject = asgn.subject;
      if (!subject) return null; // Skip if subject is missing

      const subjectAttendance = attendance.filter(a => a.subject?._id.toString() === subject._id.toString());
      const subjectSchedule = schedules.filter(s => s.subject?._id.toString() === subject._id.toString());
      
      const theoryAttendance = subjectAttendance.filter(a => a.type === 'Theory');
      const practicalAttendance = subjectAttendance.filter(a => a.type === 'Practical');
      
      const theorySchedule = subjectSchedule.filter(s => s.type === 'Theory' || s.type === 'Both');
      const practicalSchedule = subjectSchedule.filter(s => s.type === 'Practical' || s.type === 'Both');

      return {
        subjectId: subject._id,
        name: subject.name,
        code: subject.code,
        supportedTypes: asgn.type === 'Both' ? ['Theory', 'Practical'] : [asgn.type],
        theory: {
          attendance: theoryAttendance,
          schedule: theorySchedule,
          stats: {
            present: theoryAttendance.filter(a => a.status === 'Present').length,
            absent: theoryAttendance.filter(a => a.status === 'Absent').length,
            total: theoryAttendance.length
          }
        },
        practical: {
          attendance: practicalAttendance,
          schedule: practicalSchedule,
          stats: {
            present: practicalAttendance.filter(a => a.status === 'Present').length,
            absent: practicalAttendance.filter(a => a.status === 'Absent').length,
            total: practicalAttendance.length
          }
        }
      };
    }).filter(s => s !== null);

    res.json({ 
      _id: batch._id,
      batchName: batch.name,
      studentGroup,
      subjects: subjectsData,
      overallSummary: {
        present: attendance.filter(a => a.status === 'Present').length,
        absent: attendance.filter(a => a.status === 'Absent').length,
        total: attendance.length
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Fetch all available batches
exports.getAvailableBatches = async (req, res) => {
  try {
    const batches = await Batch.find({}, 'name');
    res.json(batches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Student chooses/joins a batch
exports.chooseBatch = async (req, res) => {
  try {
    const { batchId } = req.body;
    const studentId = req.user.id;

    // Check if student is already in a batch
    const existingBatch = await Batch.findOne({ students: studentId });
    if (existingBatch) {
      return res.status(400).json({ message: 'You are already assigned to a batch. Please contact admin to change it.' });
    }

    // Add student to the new batch
    const batch = await Batch.findByIdAndUpdate(
      batchId,
      { $addToSet: { students: studentId } },
      { new: true }
    );

    if (!batch) {
      return res.status(404).json({ message: 'Batch not found' });
    }

    res.json({ message: 'Joined batch successfully', batch });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Fetch schedule for the batch the student belongs to
exports.getStudentSchedule = async (req, res) => {
  try {
    const studentId = req.user.id;
    // Find batch where student is enrolled
    const batch = await Batch.findOne({ students: studentId });

    if (!batch) {
      return res.status(404).json({ message: 'Student is not assigned to any batch' });
    }

    // Find student's group
    const studentGroup = batch.groups?.find(g => 
      g.students.some(sId => sId.toString() === studentId.toString())
    )?.name || 'All';

    const allSchedules = await Schedule.find({ 
      batch: batch._id,
      $or: [
        { group: 'All' },
        { group: studentGroup }
      ]
    })
      .populate('subject', 'name code')
      .populate('teacher', 'name email')
      .sort({ date: 1, startTime: 1 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySchedules = allSchedules.filter(s => {
      const sDate = new Date(s.date);
      sDate.setHours(0, 0, 0, 0);
      return sDate.getTime() === today.getTime();
    });

    const otherSchedules = allSchedules.filter(s => {
      const sDate = new Date(s.date);
      sDate.setHours(0, 0, 0, 0);
      return sDate.getTime() !== today.getTime();
    });

    res.json({ 
      batch: batch.name, 
      todaySchedules, 
      otherSchedules 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};