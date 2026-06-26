require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const seedLibrarian = async () => {
  try {
    await mongoose.connect(process.env.DATABASE_URL);
    console.log('✅ Connected to MongoDB');

    // Check if librarian already exists
    const existingLibrarian = await User.findOne({ role: 'librarian' });
    if (existingLibrarian) {
      console.log('ℹ️  Librarian already exists:', existingLibrarian.email);
      process.exit(0);
    }

    // Create default librarian
    const librarian = await User.create({
      name: 'Admin Librarian',
      email: 'librarian@library.com',
      password: 'librarian123',
      role: 'librarian',
    });

    console.log('✅ Default librarian created:');
    console.log('   Email   :', librarian.email);
    console.log('   Password: librarian123');
    console.log('   Role    :', librarian.role);
    console.log('\n⚠️  Change the password after first login!');
  } catch (error) {
    console.error('❌ Seeder error:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seedLibrarian();
