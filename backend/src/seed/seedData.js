require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');

function createSamplePdf(filename, heading, bodyLine) {
  const dir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  const safeHeading = heading.replace(/[()\\]/g, '');
  const safeBody = bodyLine.replace(/[()\\]/g, '');
  const stream = `BT /F1 16 Tf 50 750 Td (${safeHeading}) Tj /F1 11 Tf 0 -28 Td (${safeBody}) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${stream.length} >> stream
${stream}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000390 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
460
%%EOF`;
  fs.writeFileSync(filePath, pdf, 'utf8');
  return `/uploads/${filename}`;
}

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

  const mlPdfPath = createSamplePdf(
    'ai501-ml-notes.pdf',
    'AI501 - Machine Learning Foundations Lecture Notes',
    'Topics: Linear Regression, Cost Function MSE, Gradient Descent & Evaluation Metrics.'
  );
  const devopsPdfPath = createSamplePdf(
    'do506-devops-guide.pdf',
    'DO506 - DevOps & Cloud Automation Lab Manual',
    'Topics: Multi-stage Dockerfiles, Kubernetes Deployments, Jenkins CI/CD & SonarQube.'
  );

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
    name: 'Aarav Sharma',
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
        title: 'Video Lecture: Gradient Descent & Linear Regression',
        description: 'Visual intuition of cost functions and optimization',
        materialType: 'video',
        resourceUrl: 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
        addedBy: faculty1._id
      },
      {
        title: 'Unit 1 Lecture Notes (PDF)',
        description: 'Downloadable PDF summary of regression and metrics',
        materialType: 'pdf',
        filePath: mlPdfPath,
        fileOriginalName: 'ai501-ml-notes.pdf',
        addedBy: faculty1._id
      },
      {
        title: 'Key Formulas & Study Summary',
        description: 'Quick revision sheet before Unit 1 quiz',
        materialType: 'note',
        content:
          '1. Mean Squared Error (MSE) = (1/n) * sum((y - y_hat)^2)\n2. Gradient Descent update: w := w - alpha * dJ/dw\n3. Always split data into Train / Validation / Test sets before feature scaling.',
        addedBy: faculty1._id
      },
      {
        title: 'Scikit-Learn Official Documentation',
        description: 'Reference guide for supervised learning algorithms',
        materialType: 'link',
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
        title: 'Video Tutorial: Docker & Kubernetes Crash Course',
        description: 'Containers, Pods, Deployments, Services, and Ingress explained',
        materialType: 'video',
        resourceUrl: 'https://www.youtube.com/watch?v=X48VuDVv0do',
        addedBy: faculty2._id
      },
      {
        title: 'DevOps Lab Manual (PDF)',
        description: 'Step-by-step lab manual for Docker, K8s & Jenkins',
        materialType: 'pdf',
        filePath: devopsPdfPath,
        fileOriginalName: 'do506-devops-guide.pdf',
        addedBy: faculty2._id
      },
      {
        title: 'Kubernetes Official Documentation',
        description: 'Reference for Deployments, Services, ConfigMaps, and Secrets',
        materialType: 'link',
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
