const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');

let mongoServer;

beforeAll(async () => {
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
    await mongoose.connection.db.dropDatabase();
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }
});

afterAll(async () => {
  if (process.env.TEST_MONGO_URI && mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
  }
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('EduTrack REST API Integration Tests', () => {
  let adminToken;
  let facultyToken;
  let studentToken;
  let studentId;
  let facultyId;
  let courseId;
  let assignmentId;
  let submissionId;

  test('GET /api/health returns 200 ok when DB connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  test('Auth: register student & faculty, block admin self-registration, create admin', async () => {
    const studentRes = await request(app).post('/api/auth/register').send({
      name: 'Test Student',
      email: 'student.test@edutrack.edu',
      password: 'Password123!',
      role: 'student',
      enrollmentId: '4VV24AI099'
    });
    expect(studentRes.statusCode).toBe(201);
    studentToken = studentRes.body.token;
    studentId = studentRes.body.user._id;

    const facultyRes = await request(app).post('/api/auth/register').send({
      name: 'Test Faculty',
      email: 'faculty.test@edutrack.edu',
      password: 'Password123!',
      role: 'faculty'
    });
    expect(facultyRes.statusCode).toBe(201);
    facultyToken = facultyRes.body.token;
    facultyId = facultyRes.body.user._id;

    // Attempting role=admin on public register downgrades safely or fails validation
    const badRoleRes = await request(app).post('/api/auth/register').send({
      name: 'Hacker',
      email: 'hacker@edutrack.edu',
      password: 'Password123!',
      role: 'admin'
    });
    expect(badRoleRes.statusCode).toBe(400);

    // Seed an admin directly via Mongoose model for RBAC tests
    const User = require('../src/models/User');
    await User.create({
      name: 'Test Admin',
      email: 'admin.test@edutrack.edu',
      password: 'Password123!',
      role: 'admin'
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin.test@edutrack.edu',
      password: 'Password123!'
    });
    expect(loginRes.statusCode).toBe(200);
    adminToken = loginRes.body.token;
  });

  test('RBAC: Student cannot create courses (403); Admin creates course and enrolls student', async () => {
    const forbiddenRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ code: 'CS101', title: 'Intro', description: 'Test' });
    expect(forbiddenRes.statusCode).toBe(403);

    const createRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'AI501',
        title: 'Machine Learning',
        description: 'ML course description',
        facultyId
      });
    expect(createRes.statusCode).toBe(201);
    courseId = createRes.body.course._id;

    const enrollRes = await request(app)
      .post(`/api/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ studentId });
    expect(enrollRes.statusCode).toBe(200);
    expect(enrollRes.body.course.students.length).toBe(1);

    const matRes = await request(app)
      .post(`/api/courses/${courseId}/materials`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        title: 'Intro Video Lecture',
        materialType: 'video',
        resourceUrl: 'https://www.youtube.com/watch?v=IHZwWFHWa-w'
      });
    expect(matRes.statusCode).toBe(201);
    expect(matRes.body.materials.length).toBe(1);

    const delMatRes = await request(app)
      .delete(`/api/courses/${courseId}/materials/${matRes.body.materials[0]._id}`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(delMatRes.statusCode).toBe(200);
    expect(delMatRes.body.materials.length).toBe(0);
  });

  test('Assignments: Faculty creates assignment, student submits, faculty grades', async () => {
    const deadline = new Date(Date.now() + 86400000).toISOString();
    const assignRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        courseId,
        title: 'Regression Homework',
        description: 'Solve linear regression equations',
        deadline,
        maxMarks: 100
      });
    expect(assignRes.statusCode).toBe(201);
    assignmentId = assignRes.body.assignment._id;

    const submitRes = await request(app)
      .post(`/api/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ textResponse: 'Here is my completed solution.' });
    expect(submitRes.statusCode).toBe(201);
    submissionId = submitRes.body.submission._id;

    const evalRes = await request(app)
      .put(`/api/assignments/submissions/${submissionId}/evaluate`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ marks: 88, feedback: 'Great job!' });
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.submission.status).toBe('evaluated');
    expect(evalRes.body.submission.marks).toBe(88);
  });

  test('Attendance: Faculty marks attendance and duplicate date is prevented (409)', async () => {
    const date = '2026-12-15';
    const markRes = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        courseId,
        date,
        records: [{ studentId, status: 'present' }]
      });
    expect(markRes.statusCode).toBe(201);

    const dupRes = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        courseId,
        date,
        records: [{ studentId, status: 'absent' }]
      });
    expect(dupRes.statusCode).toBe(409);

    const myAtt = await request(app)
      .get('/api/attendance/my')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(myAtt.statusCode).toBe(200);
    expect(myAtt.body.overallPercentage).toBe(100);
  });

  test('Reports: Student progress and Admin dashboard return accurate metrics', async () => {
    const progressRes = await request(app)
      .get('/api/reports/progress')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(progressRes.statusCode).toBe(200);
    expect(progressRes.body.summary.averageGradePercentage).toBe(88);
    expect(progressRes.body.summary.attendancePercentage).toBe(100);

    const adminDash = await request(app)
      .get('/api/reports/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDash.statusCode).toBe(200);
    expect(adminDash.body.summary.totalCourses).toBe(1);
  });
});
