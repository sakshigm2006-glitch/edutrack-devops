const User = require('../models/User');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

async function buildStudentProgress(studentId) {
  const enrolledCourses = await Course.find({ students: studentId })
    .populate('faculty', 'name')
    .lean();
  const courseIds = enrolledCourses.map((c) => c._id);

  const [assignments, submissions, attendanceRecords] = await Promise.all([
    Assignment.find({ course: { $in: courseIds } }).populate('course', 'code title').lean(),
    Submission.find({ student: studentId }).populate('assignment', 'title maxMarks deadline').lean(),
    Attendance.find({ student: studentId }).lean()
  ]);

  const submissionMap = new Map(submissions.map((s) => [s.assignment?._id?.toString(), s]));
  const totalAssignments = assignments.length;
  const submittedCount = assignments.filter((a) => submissionMap.has(a._id.toString())).length;
  const evaluatedSubmissions = submissions.filter((s) => s.status === 'evaluated' && s.assignment);

  let totalEarned = 0;
  let totalPossible = 0;
  for (const sub of evaluatedSubmissions) {
    totalEarned += sub.marks || 0;
    totalPossible += sub.assignment.maxMarks || 0;
  }
  const averageGradePct = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

  const totalAtt = attendanceRecords.length;
  const attendedAtt = attendanceRecords.filter((r) => r.status !== 'absent').length;
  const attendancePct = totalAtt > 0 ? Math.round((attendedAtt / totalAtt) * 100) : 0;

  const coursePerformance = enrolledCourses.map((course) => {
    const cId = course._id.toString();
    const cAssignments = assignments.filter((a) => a.course._id.toString() === cId);
    const cEvaluated = evaluatedSubmissions.filter((s) => s.course.toString() === cId);
    const cAtt = attendanceRecords.filter((r) => r.course.toString() === cId);

    const cEarned = cEvaluated.reduce((acc, s) => acc + (s.marks || 0), 0);
    const cMax = cEvaluated.reduce((acc, s) => acc + (s.assignment.maxMarks || 0), 0);
    const cGradePct = cMax > 0 ? Math.round((cEarned / cMax) * 100) : 0;
    const cAttPct =
      cAtt.length > 0
        ? Math.round((cAtt.filter((r) => r.status !== 'absent').length / cAtt.length) * 100)
        : 0;

    return {
      courseId: cId,
      code: course.code,
      title: course.title,
      facultyName: course.faculty?.name || 'Unassigned',
      totalAssignments: cAssignments.length,
      completedAssignments: cAssignments.filter((a) => submissionMap.has(a._id.toString())).length,
      gradePercentage: cGradePct,
      attendancePercentage: cAttPct
    };
  });

  const completionPct =
    totalAssignments > 0 ? Math.round((submittedCount / totalAssignments) * 100) : 0;
  const overallProgress = Math.round((completionPct + averageGradePct + attendancePct) / 3);

  const upcomingDeadlines = assignments
    .filter((a) => !submissionMap.has(a._id.toString()) && new Date(a.deadline) >= new Date())
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);

  const recentGrades = evaluatedSubmissions
    .sort((a, b) => new Date(b.evaluatedAt) - new Date(a.evaluatedAt))
    .slice(0, 5);

  return {
    summary: {
      enrolledCourses: enrolledCourses.length,
      totalAssignments,
      submittedAssignments: submittedCount,
      pendingAssignments: Math.max(0, totalAssignments - submittedCount),
      completionPercentage: completionPct,
      averageGradePercentage: averageGradePct,
      attendancePercentage: attendancePct,
      overallProgress
    },
    coursePerformance,
    upcomingDeadlines,
    recentGrades
  };
}

const getDashboardStats = asyncHandler(async (req, res) => {
  if (req.user.role === 'student') {
    const progress = await buildStudentProgress(req.user._id);
    return res.json({ role: 'student', ...progress });
  }

  if (req.user.role === 'faculty') {
    const courses = await Course.find({ faculty: req.user._id }).populate('students', 'name');
    const courseIds = courses.map((c) => c._id);
    const uniqueStudents = new Set();
    for (const c of courses) {
      for (const s of c.students) uniqueStudents.add(s._id.toString());
    }

    const [assignments, pendingEvaluations, recentSubmissions] = await Promise.all([
      Assignment.find({ course: { $in: courseIds } }),
      Submission.countDocuments({ course: { $in: courseIds }, status: 'submitted' }),
      Submission.find({ course: { $in: courseIds } })
        .populate('student', 'name enrollmentId')
        .populate('assignment', 'title maxMarks')
        .populate('course', 'code')
        .sort({ submittedAt: -1 })
        .limit(6)
    ]);

    const courseChart = await Promise.all(
      courses.map(async (c) => {
        const subCount = await Submission.countDocuments({ course: c._id });
        return {
          code: c.code,
          students: c.students.length,
          submissions: subCount
        };
      })
    );

    return res.json({
      role: 'faculty',
      summary: {
        assignedCourses: courses.length,
        totalStudents: uniqueStudents.size,
        totalAssignments: assignments.length,
        pendingEvaluations
      },
      courseChart,
      recentSubmissions
    });
  }

  // Admin dashboard
  const [totalStudents, totalFaculty, totalCourses, totalAssignments, totalSubmissions, evaluatedCount] =
    await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'faculty' }),
      Course.countDocuments(),
      Assignment.countDocuments(),
      Submission.countDocuments(),
      Submission.countDocuments({ status: 'evaluated' })
    ]);

  const courses = await Course.find().select('code title students').lean();
  const enrollmentChart = courses.map((c) => ({
    code: c.code,
    students: c.students.length
  }));

  const recentActivity = await Submission.find()
    .populate('student', 'name')
    .populate('course', 'code')
    .populate('assignment', 'title')
    .sort({ updatedAt: -1 })
    .limit(6);

  return res.json({
    role: 'admin',
    summary: {
      totalStudents,
      totalFaculty,
      totalCourses,
      totalAssignments,
      totalSubmissions,
      evaluatedSubmissions: evaluatedCount
    },
    enrollmentChart,
    recentActivity
  });
});

const getStudentProgress = asyncHandler(async (req, res) => {
  const targetStudentId =
    req.user.role === 'student' ? req.user._id : req.params.studentId || req.user._id;
  if (req.user.role === 'student' && targetStudentId.toString() !== req.user._id.toString()) {
    throw new AppError('Students can only view their own progress', 403);
  }
  const progress = await buildStudentProgress(targetStudentId);
  res.json(progress);
});

const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);
  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });
  res.json({ notifications, unreadCount });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOne({ _id: req.params.id, user: req.user._id });
  if (!notif) throw new AppError('Notification not found', 404);
  notif.isRead = true;
  await notif.save();
  res.json({ message: 'Notification marked read' });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ message: 'All notifications marked read' });
});

module.exports = {
  getDashboardStats,
  getStudentProgress,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
