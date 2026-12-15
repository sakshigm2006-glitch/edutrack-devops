require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Course.deleteMany({}),
    Assignment.deleteMany({}),
    Submission.deleteMany({}),
    Attendance.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const admin = await User.create({
    name: 'Dr. Ananya Rao',
    email: 'admin@edutrack.edu',
    password: 'Password123!',
    role: 'admin',
    department: 'Administration',
    enrollmentId: 'ADM001'
  });

  const faculty1 = await User.create({
    name: 'Prof. Vikram Sharma',
    email: 'faculty@edutrack.edu',
    password: 'Password123!',
    role: 'faculty',
    department: 'AIML',
    enrollmentId: 'FAC101'
  });

  const faculty2 = await User.create({
    name: 'Prof. Meera Nair',
    email: 'meera@edutrack.edu',
    password: 'Password123!',
    role: 'faculty',
    department: 'DevOps & Cloud',
    enrollmentId: 'FAC102'
  });

  const student1 = await User.create({
    name: 'Sakshi Patel',
    email: 'student@edutrack.edu',
    password: 'Password123!',
    role: 'student',
    department: 'AIML',
    enrollmentId: '4VV24AI001'
  });

  const student2 = await User.create({
    name: 'Rohan Kulkarni',
    email: 'rohan@edutrack.edu',
    password: 'Password123!',
    role: 'student',
    department: 'AIML',
    enrollmentId: '4VV24AI002'
  });

  const course1 = await Course.create({
    code: 'AI501',
    title: 'Machine Learning Foundations',
    description: 'Supervised, unsupervised learning, evaluation metrics, and neural networks.',
    semester: 'Semester V',
    credits: 4,
    faculty: faculty1._id,
    students: [student1._id, student2._id],
    materials: [
      {
        title: 'Lecture 1: Linear & Logistic Regression',
        description: 'Slides and gradient descent derivations',
        resourceUrl: 'https://scikit-learn.org/stable/user_guide.html',
        addedBy: faculty1._id
      }
    ]
  });

  const course2 = await Course.create({
    code: 'DO506',
    title: 'DevOps & Cloud Automation',
    description: 'Git, Docker containers, Kubernetes orchestration, Jenkins CI/CD, and SonarQube.',
    semester: 'Semester V',
    credits: 3,
    faculty: faculty2._id,
    students: [student1._id, student2._id],
    materials: [
      {
        title: 'Docker & Kubernetes Lab Guide',
        description: 'Multi-stage builds and Kubernetes manifests',
        resourceUrl: 'https://kubernetes.io/docs/home/',
        addedBy: faculty2._id
      }
    ]
  });

  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const assign1 = await Assignment.create({
    course: course1._id,
    createdBy: faculty1._id,
    title: 'Lab 1: Linear Regression from Scratch',
    description: 'Implement gradient descent in Python and report MSE on the housing dataset.',
    deadline: nextWeek,
    maxMarks: 100
  });

  await Assignment.create({
    course: course2._id,
    createdBy: faculty2._id,
    title: 'CI/CD Pipeline Design Exercise',
    description: 'Write a declarative Jenkinsfile with SonarQube and Docker Hub integration.',
    deadline: twoWeeks,
    maxMarks: 50
  });

  await Submission.create({
    assignment: assign1._id,
    course: course1._id,
    student: student1._id,
    textResponse: 'Implemented vectorized gradient descent with learning rate 0.01; achieved MSE 0.042.',
    status: 'evaluated',
    marks: 92,
    feedback: 'Clean derivation and well-documented convergence plot.',
    evaluatedBy: faculty1._id,
    evaluatedAt: new Date()
  });

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  await Attendance.insertMany([
    { course: course1._id, student: student1._id, date: yesterday, status: 'present', markedBy: faculty1._id },
    { course: course1._id, student: student2._id, date: yesterday, status: 'absent', markedBy: faculty1._id },
    { course: course1._id, student: student1._id, date: today, status: 'present', markedBy: faculty1._id },
    { course: course1._id, student: student2._id, date: today, status: 'present', markedBy: faculty1._id },
    { course: course2._id, student: student1._id, date: today, status: 'present', markedBy: faculty2._id }
  ]);

  await Notification.create({
    user: student1._id,
    title: 'Welcome to EduTrack',
    message: `Your account is active under ${admin.department} admin portal. You are enrolled in AI501 and DO506.`,
    type: 'info'
  });

  console.log('Seed completed successfully!');
  console.log('Demo logins (password: Password123!):');
  console.log('  Admin:   admin@edutrack.edu');
  console.log('  Faculty: faculty@edutrack.edu');
  console.log('  Student: student@edutrack.edu');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
