const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Submission = require('../models/Submission');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { getAuthorizedCourse } = require('../services/courseAccessService');
const { notifyUsers } = require('../services/notificationService');

const listAssignments = asyncHandler(async (req, res) => {
  const { courseId } = req.query;
  let courseFilter = {};

  if (req.user.role === 'student') {
    const enrolledCourses = await Course.find({ students: req.user._id }).select('_id');
    const enrolledIds = enrolledCourses.map((c) => c._id);
    courseFilter = { course: courseId ? courseId : { $in: enrolledIds } };
    if (courseId && !enrolledIds.some((id) => id.toString() === courseId)) {
      throw new AppError('You are not enrolled in this course', 403);
    }
  } else if (req.user.role === 'faculty') {
    const facultyCourses = await Course.find({ faculty: req.user._id }).select('_id');
    const facultyIds = facultyCourses.map((c) => c._id);
    courseFilter = { course: courseId ? courseId : { $in: facultyIds } };
    if (courseId && !facultyIds.some((id) => id.toString() === courseId)) {
      throw new AppError('You are not assigned to this course', 403);
    }
  } else if (courseId) {
    courseFilter = { course: courseId };
  }

  const assignments = await Assignment.find(courseFilter)
    .populate('course', 'code title')
    .populate('createdBy', 'name email')
    .sort({ deadline: 1 });

  if (req.user.role === 'student') {
    const mySubmissions = await Submission.find({ student: req.user._id });
    const subMap = new Map(mySubmissions.map((s) => [s.assignment.toString(), s]));
    const enriched = assignments.map((a) => ({
      ...a.toObject(),
      mySubmission: subMap.get(a._id.toString()) || null
    }));
    return res.json({ assignments: enriched });
  }

  const submissionCounts = await Submission.aggregate([
    { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
    {
      $group: {
        _id: '$assignment',
        total: { $sum: 1 },
        evaluated: { $sum: { $cond: [{ $eq: ['$status', 'evaluated'] }, 1, 0] } }
      }
    }
  ]);
  const countMap = new Map(submissionCounts.map((c) => [c._id.toString(), c]));
  const enriched = assignments.map((a) => {
    const stats = countMap.get(a._id.toString()) || { total: 0, evaluated: 0 };
    return { ...a.toObject(), submissionStats: stats };
  });

  return res.json({ assignments: enriched });
});

const createAssignment = asyncHandler(async (req, res) => {
  const { courseId, title, description, deadline, maxMarks } = req.body;
  const course = await getAuthorizedCourse(courseId, req.user, 'manage');

  const parsedDeadline = new Date(deadline);
  if (Number.isNaN(parsedDeadline.getTime())) {
    throw new AppError('Invalid deadline date', 400);
  }

  const assignment = await Assignment.create({
    course: course._id,
    createdBy: req.user._id,
    title,
    description,
    deadline: parsedDeadline,
    maxMarks
  });

  await notifyUsers(course.students, {
    title: `New Assignment: ${title}`,
    message: `Due ${parsedDeadline.toLocaleDateString()} for ${course.code} (${maxMarks} marks).`,
    type: 'assignment'
  });

  const populated = await Assignment.findById(assignment._id).populate('course', 'code title');
  res.status(201).json({ message: 'Assignment created successfully', assignment: populated });
});

const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  const course = await getAuthorizedCourse(assignment.course, req.user, 'view');

  if (new Date() > new Date(assignment.deadline)) {
    throw new AppError('Submission deadline has passed', 400);
  }

  const textResponse = (req.body.textResponse || '').trim();
  const filePath = req.file ? `/uploads/${req.file.filename}` : '';
  const fileOriginalName = req.file ? req.file.originalname : '';

  if (!textResponse && !filePath) {
    throw new AppError('Provide either a text response or upload a file', 400);
  }

  const existing = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id
  });

  if (existing && existing.status === 'evaluated') {
    throw new AppError('Cannot resubmit an assignment that has already been evaluated', 400);
  }

  let submission;
  if (existing) {
    existing.textResponse = textResponse || existing.textResponse;
    if (filePath) {
      existing.filePath = filePath;
      existing.fileOriginalName = fileOriginalName;
    }
    existing.submittedAt = new Date();
    submission = await existing.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      course: course._id,
      student: req.user._id,
      textResponse,
      filePath,
      fileOriginalName
    });
  }

  if (course.faculty) {
    await notifyUsers([course.faculty], {
      title: 'New Assignment Submission',
      message: `${req.user.name} submitted "${assignment.title}" (${course.code}).`,
      type: 'assignment'
    });
  }

  res.status(201).json({ message: 'Assignment submitted successfully', submission });
});

const getAssignmentSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new AppError('Assignment not found', 404);

  await getAuthorizedCourse(assignment.course, req.user, 'manage');

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('student', 'name email enrollmentId department')
    .populate('evaluatedBy', 'name')
    .sort({ submittedAt: -1 });

  res.json({ assignment, submissions });
});

const evaluateSubmission = asyncHandler(async (req, res) => {
  const { marks, feedback } = req.body;
  const submission = await Submission.findById(req.params.submissionId).populate('assignment');
  if (!submission) {
    throw new AppError('Submission not found', 404);
  }

  await getAuthorizedCourse(submission.course, req.user, 'manage');

  const numericMarks = Number(marks);
  if (Number.isNaN(numericMarks) || numericMarks < 0 || numericMarks > submission.assignment.maxMarks) {
    throw new AppError(`Marks must be between 0 and ${submission.assignment.maxMarks}`, 400);
  }

  submission.marks = numericMarks;
  submission.feedback = (feedback || '').trim();
  submission.status = 'evaluated';
  submission.evaluatedBy = req.user._id;
  submission.evaluatedAt = new Date();
  await submission.save();

  await notifyUsers([submission.student], {
    title: 'Assignment Graded',
    message: `You scored ${numericMarks}/${submission.assignment.maxMarks} on "${submission.assignment.title}".`,
    type: 'grade'
  });

  const populated = await Submission.findById(submission._id)
    .populate('student', 'name email enrollmentId')
    .populate('evaluatedBy', 'name');

  res.json({ message: 'Submission evaluated successfully', submission: populated });
});

module.exports = {
  listAssignments,
  createAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  evaluateSubmission
};
