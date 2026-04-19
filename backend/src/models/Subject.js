const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  supportedTypes: { 
    type: [String], 
    enum: ['Theory', 'Practical'], 
    default: ['Theory'] 
  },
  theoryTopics: [{ type: String }],
  practicalList: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Subject', subjectSchema);