require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Department = require('./models/Department');
const Doctor = require('./models/Doctor');
const Patient = require('./models/Patient');
const Appointment = require('./models/Appointment');
const Prescription = require('./models/Prescription');
const MedicalReport = require('./models/MedicalReport');
const connectDB = require('./config/db');

// Read dummy data defaults from .env
const {
  ADMIN_EMAIL = 'admin@hospital.com',
  ADMIN_PASSWORD = 'Admin@123',
  ADMIN_NAME = 'Super Admin',
  DOCTOR_EMAIL = 'doctor@hospital.com',
  DOCTOR_PASSWORD = 'Doctor@123',
  DOCTOR_NAME = 'Dr. John Smith',
  PATIENT_EMAIL = 'patient@hospital.com',
  PATIENT_PASSWORD = 'Patient@123',
  PATIENT_NAME = 'Jane Doe',
} = process.env;

const seedData = async () => {
  try {
    await connectDB();

    console.log('Clearing existing data...');
    // Clear all existing data to prevent conflicts during seed
    await User.deleteMany();
    await Department.deleteMany();
    await Doctor.deleteMany();
    await Patient.deleteMany();
    await Appointment.deleteMany();
    await Prescription.deleteMany();
    await MedicalReport.deleteMany();

    console.log('Seeding departments...');
    const cardiology = await Department.create({
      name: 'Cardiology',
      description: 'Heart and cardiovascular system',
    });
    const neurology = await Department.create({
      name: 'Neurology',
      description: 'Nervous system and brain disorders',
    });

    console.log('Seeding users...');
    // Create Admin
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      phone: '1234567890',
    });
    console.log(`✅ Admin created: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);

    // Create Doctors
    const doctorUser = await User.create({
      name: DOCTOR_NAME,
      email: DOCTOR_EMAIL,
      password: DOCTOR_PASSWORD,
      role: 'doctor',
      phone: '9876543210',
    });
    const doc1 = await Doctor.create({
      user: doctorUser._id,
      department: cardiology._id,
      specialization: 'Cardiologist',
      experience: 10,
      consultationFee: 500,
    });
    console.log(`✅ Doctor created: ${DOCTOR_EMAIL} / ${DOCTOR_PASSWORD}`);

    const doctorUser2 = await User.create({
      name: 'Dr. Sarah Connor',
      email: 'sarah@hospital.com',
      password: 'Doctor@123',
      role: 'doctor',
      phone: '9876543211',
    });
    const doc2 = await Doctor.create({
      user: doctorUser2._id,
      department: neurology._id,
      specialization: 'Neurologist',
      experience: 8,
      consultationFee: 600,
    });

    // Create Patients
    const patientUser = await User.create({
      name: PATIENT_NAME,
      email: PATIENT_EMAIL,
      password: PATIENT_PASSWORD,
      role: 'patient',
      phone: '5555555555',
    });
    const pat1 = await Patient.create({
      user: patientUser._id,
      gender: 'male',
      bloodGroup: 'O+',
      dateOfBirth: new Date('1990-01-01'),
    });
    console.log(`✅ Patient created: ${PATIENT_EMAIL} / ${PATIENT_PASSWORD}`);

    const patientUser2 = await User.create({
      name: 'Michael Bay',
      email: 'michael@hospital.com',
      password: 'Patient@123',
      role: 'patient',
      phone: '5555555556',
    });
    const pat2 = await Patient.create({
      user: patientUser2._id,
      gender: 'male',
      bloodGroup: 'A+',
      dateOfBirth: new Date('1985-06-15'),
    });

    console.log('Seeding appointments and prescriptions...');
    
    // Generate dates
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Appointments for Doc1
    const apt1 = await Appointment.create({
      patient: pat1._id,
      doctor: doc1._id,
      department: cardiology._id,
      appointmentDate: today,
      timeSlot: '10:00',
      reason: 'Regular heart checkup',
      status: 'scheduled'
    });

    const apt2 = await Appointment.create({
      patient: pat2._id,
      doctor: doc1._id,
      department: cardiology._id,
      appointmentDate: yesterday,
      timeSlot: '11:00',
      reason: 'Chest pain consultation',
      status: 'completed'
    });

    // Appointments for Doc2
    const apt3 = await Appointment.create({
      patient: pat1._id,
      doctor: doc2._id,
      department: neurology._id,
      appointmentDate: tomorrow,
      timeSlot: '09:00',
      reason: 'Migraine follow-up',
      status: 'confirmed'
    });

    // Create Prescription for the completed appointment
    await Prescription.create({
      patient: pat2._id,
      doctor: doc1._id,
      appointment: apt2._id,
      medications: [
        { name: 'Aspirin', dosage: '75mg', frequency: 'Once daily', duration: '30 days' }
      ],
      instructions: 'Take after meals. Avoid heavy exercise.'
    });

    // Create Medical Report for pat2
    await MedicalReport.create({
      patient: pat2._id,
      doctor: doc1._id,
      appointment: apt2._id,
      title: 'ECG Report',
      type: 'test',
      description: 'Normal sinus rhythm',
      fileUrl: '/uploads/dummy-report.pdf' // Assuming some dummy path
    });

    console.log('🎉 Data successfully seeded!');
    process.exit();
  } catch (error) {
    console.error('❌ Error with data import', error);
    process.exit(1);
  }
};

seedData();
