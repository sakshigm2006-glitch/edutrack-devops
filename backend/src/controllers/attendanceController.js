const Attendance = require('../models/Attendance');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { getAuthorizedCourse } = require('../services/courseAccessService');
const { notifyUsers } = require('../services/notificationService');

const markAttendance = asyncHandler(async (req, res) => {
  const { courseId, date, records } = req.body;
  const course = await getAuthorizedCourse(courseId, req.user, 'manage');

  if (!Array.isArray(records) || records.length === 0) {
    throw new AppError('Attendance records array is required', 400);
  }

  const enrolledSet = new Set(course.students.map((id) => id.toString()));
  for (const rec of records) {
    if (!enrolledSet.has(String(rec.studentId))) {
      throw new AppError(`Student ${rec.studentId} is not enrolled in ${course.code}`, 400);
    }
    if (!['present', 'absent', 'late'].includes(rec.status)) {
      throw new AppError('Attendance status must be present, absent, or late', 400);
    }
  }

  const existingForDate = await Attendance.findOne({
    course: course._id,
    date,
    student: { $in: records.map((r) => r.studentId) }
  });
  if (existingForDate) {
    throw new AppError(
      `Attendance already recorded for ${course.code} on ${date}. Use edit to update an existing entry.`,
      409
    );
  }

  const docs = records.map((rec) => ({
    course: course._id,
    student: rec.studentId,
    date,
    status: rec.status,
    markedBy: req.user._id
  }));

  const created = await Attendance.insertMany(docs);

  const absentIds = records.filter((r) => r.status === 'absent').map((r) => r.studentId);
  if (absentIds.length > 0) {
    await notifyUsers(absentIds, {
      title: `Attendance Marked Absent (${course.code})`,
      message: `You were marked absent for ${course.title} on ${date}.`,
      type: 'attendance'
    });
  }

  res.status(201).json({ message: 'Attendance recorded successfully', records: created });
});

const updateAttendanceRecord = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['present', 'absent', 'late'].includes(status)) {
    throw new AppError('Status must be present, absent, or late', 400);
  }

  const record = await Attendance.findById(req.params.id);
  if (!record) {
    throw new AppError('Attendance record not found', 404);
  }

  await getAuthorizedCourse(record.course, req.user, 'manage');
  record.status = status;
  record.markedBy = req.user._id;
  await record.save();

  res.json({ message: 'Attendance updated', record });
});

const getCourseAttendance = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const { date } = req.query;
  await getAuthorizedCourse(courseId, req.user, 'manage');

  const filter = { course: courseId };
  if (date) filter.date = date;

  const records = await Attendance.find(filter)
    .populate('student', 'name email enrollmentId')
    .sort({ date: -1 });

  res.json({ records });
});

const getMyAttendance = asyncHandler(async (req, res) => {
  const { courseId } = req.query;
  const filter = { student: req.user._id };
  if (courseId) filter.course = courseId;

  const records = await Attendance.find(filter)
    .populate('course', 'code title')
    .sort({ date: -1 });

  const courseStatsMap = new Map();
  let totalClasses = 0;
  let attendedClasses = 0;

  for (const rec of records) {
    if (!rec.course) continue;
    const cId = rec.course._id.toString();
    if (!courseStatsMap.has(cId)) {
      courseStatsMap.set(cId, {
        courseId: cId,
        code: rec.course.code,
        title: rec.course.title,
        total: 0,
        present: 0,
        late: 0,
        absent: 0
      });
    }
    const stat = courseStatsMap.get(cId);
    stat.total += 1;
    stat[rec.status] += 1;

    totalClasses += 1;
    if (rec.status === 'present' || rec.status === 'late') {
      attendedClasses += 1;
    }
  }

  const byCourse = [...courseStatsMap.values()].map((s) => ({
    ...s,
    percentage: s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 0
  }));

  const overallPercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

  res.json({
    overallPercentage,
    totalClasses,
    attendedClasses,
    byCourse,
    history: records
  });
});

module.exports = {
  markAttendance,
  updateAttendanceRecord,
  getCourseAttendance,
  getMyAttendance
};
