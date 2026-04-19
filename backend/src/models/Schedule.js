const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['Theory', 'Practical', 'Both'], default: 'Theory' },
  date: { type: Date, required: true },
  startTime: { type: String, required: true }, // e.g. "16:00"
  endTime: { type: String, required: true },   // e.g. "16:55"
  group: { type: String, default: 'All' }, // 'All' for whole batch (Theory), or specific group name
}, { timestamps: true });

module.exports = mongoose.model('Schedule', scheduleSchema);