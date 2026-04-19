const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');

dotenv.config();

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB.');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@college.com' });
    if (existingAdmin) {
      console.log('Admin already exists! You can login with:');
      console.log('Email: admin@college.com');
      console.log('Password: password123');
      process.exit(0);
    }

    const admin = new User({
      name: 'College Admin',
      email: 'admin@college.com',
      password: 'password123',
      role: 'admin'
    });

    await admin.save();
    console.log('SUCCESS: Admin user created successfully!');
    console.log('Email: admin@college.com');
    console.log('Password: password123');
    process.exit(0);
  } catch (err) {
    console.error('Error creating admin:', err.message);
    process.exit(1);
  }
}

createAdmin();