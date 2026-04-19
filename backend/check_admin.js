const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB successfully!');
    const admin = await User.findOne({ email: 'admin@college.com' });
    if (admin) {
      console.log('Admin user FOUND in database.');
      console.log('Role:', admin.role);
    } else {
      console.log('Admin user NOT FOUND. You need to register it first.');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('FAILED to connect to MongoDB:', err.message);
    process.exit(1);
  });