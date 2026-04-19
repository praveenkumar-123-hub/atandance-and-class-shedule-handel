const Batch = require('../models/Batch');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const User = require('../models/User');

// Fetch batches and subjects assigned to the logged-in teacher
exports.getTeacherAssignments = async (req, res) => {
  try {
    const teacherId = req.user.id.toString();
    console.log(`[MaterialUpdate] Searching all batches for teacher: ${teacherId}`);

    // Fetch ALL batches to ensure we don't miss any due to complex query issues
    const batches = await Batch.find()
      .populate('assignments.subject')
      .populate('assignments.teacher', 'name email')
      .populate('students', 'name email')
      .populate('groups.students', 'name email');

    const result = batches.map(batch => {
      // Manually filter assignments for THIS specific teacher
      const myAssignments = (batch.assignments || []).filter(a => {
        if (!a.teacher || !a.subject) return false;
        const aTeacherId = a.teacher._id ? a.teacher._id.toString() : a.teacher.toString();
        return aTeacherId === teacherId;
      });

      if (myAssignments.length > 0) {
        return {
          _id: batch._id,
          name: batch.name,
          students: batch.students,
          groups: batch.groups,
          myAssignments: myAssignments
        };
      }
      return null;
    }).filter(b => b !== null);

    console.log(`[MaterialUpdate] Found ${result.length} batches with valid assignments for this user.`);
    res.json(result);
  } catch (error) {
    console.error('[MaterialUpdate] Critical Error in getTeacherAssignments:', error);
    res.status(500).json({ message: error.message });
  }
};
// Fetch a list of students for a specific batch
exports.getBatchStudents = async (req, res) => {
  try {
    const { batchId } = req.params;
    const { groupName } = req.query;
    const batch = await Batch.findById(batchId).populate('students', 'name email');
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found' });
    }

    let students = batch.students;
    if (groupName && groupName !== 'All') {
      const group = batch.groups.find(g => g.name === groupName);
      if (group) {
        students = batch.students.filter(s => group.students.some(gsId => gsId.toString() === s._id.toString()));
      }
    }
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Submit attendance records for a batch, subject, and date
exports.submitAttendance = async (req, res) => {
  try {
    const { date, subjectId, batchId, type, group, startTime, records } = req.body; // records: [{ studentId, status }]
    
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0,0,0,0); // Normalize date

    const promises = records.map(record => 
      Attendance.findOneAndUpdate(
        { 
          date: attendanceDate, 
          student: record.studentId, 
          subject: subjectId,
          batch: batchId,
          type: type || 'Theory',
          group: group || 'All',
          startTime: startTime // Distinguish specific session
        },
        { 
          status: record.status, 
          teacher: req.user.id 
        },
        { upsert: true, new: true }
      )
    );

    await Promise.all(promises);
    res.status(201).json({ message: 'Attendance recorded successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTeacherDashboard = async (req, res) => {
  try {
    const batchCount = await Batch.countDocuments({ 'assignments.teacher': req.user.id });
    const attendanceCount = await Attendance.countDocuments({ teacher: req.user.id });
    res.json({ batchCount, attendanceCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAttendance = async (req, res) => {
  try {
    const { date, subjectId, batchId, type, group, startTime } = req.query;
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0,0,0,0);

    const attendance = await Attendance.find({
      date: attendanceDate,
      subject: subjectId,
      batch: batchId,
      type: type || 'Theory',
      group: group || 'All',
      startTime: startTime
    });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};