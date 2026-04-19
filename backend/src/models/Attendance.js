const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['Theory', 'Practical', 'Both'], default: 'Theory' },
  group: { type: String, default: 'All' },
  startTime: { type: String, required: true }, // Added to distinguish sessions on the same day
  status: { type: String, enum: ['Present', 'Absent'], required: true },
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);