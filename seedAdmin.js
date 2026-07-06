require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const username = 'admin';     
    const plainPassword = 'YourStrongPassword123'; 
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const existing = await Admin.findOne({ username });
    if (existing) {
      console.log('Admin already exists!');
      process.exit();
    }

    const admin = new Admin({ username, password: hashedPassword });
    await admin.save();

    console.log('Admin created successfully:', username);
    process.exit();
  } catch (error) {
    console.error('Error creating admin:', error.message);
    process.exit(1);
  }
};

createAdmin();