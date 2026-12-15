const Course = require('../models/Course');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { getAuthorizedCourse } = require('../services/courseAccessService');
const { notifyUsers } = require('../services/notificationService');

const listCourses = asyncHandler(async (req, res) => {
  const { search, semester, scope } = req.query;
  const filter = {};

  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ code: regex }, { title: regex }, { description: regex }];
  }
  if (semester) {
    filter.semester = semester;
  }

  if (req.user.role === 'faculty' && scope !== 'all') {
    filter.faculty = req.user._id;
  } else if (req.user.role === 'student' && scope === 'enrolled') {
    filter.students = req.user._id;
  }

  const courses = await Course.find(filter)
    .populate('faculty', 'name email department')
    .populate('students', 'name email enrollmentId department')
    .sort({ createdAt: -1 });

  res.json({ courses });
});

const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('faculty', 'name email department')
    .populate('students', 'name email enrollmentId department');

  if (!course) {
    throw new AppError('Course not found', 404);
  }
  res.json({ course });
});

const createCourse = asyncHandler(async (req, res) => {
  const { code, title, description, semester, credits, facultyId } = req.body;

  const existing = await Course.findOne({ code: code.toUpperCase().trim() });
  if (existing) {
    throw new AppError('A course with this code already exists', 409);
  }

  let faculty = null;
  if (facultyId) {
    const facultyUser = await User.findOne({ _id: facultyId, role: 'faculty' });
    if (!facultyUser) {
      throw new AppError('Selected faculty member does not exist', 400);
    }
    faculty = facultyUser._id;
  }

  const course = await Course.create({
    code,
    title,
    description,
    semester: semester || 'Semester V',
    credits: credits || 4,
    faculty
  });

  if (faculty) {
    await notifyUsers([faculty], {
      title: 'New Course Assigned',
      message: `You have been assigned to teach ${course.code} - ${course.title}.`,
      type: 'course'
    });
  }

  const populated = await Course.findById(course._id).populate('faculty', 'name email department');
  res.status(201).json({ message: 'Course created successfully', course: populated });
});

const updateCourse = asyncHandler(async (req, res) => {
  const course = await getAuthorizedCourse(req.params.id, req.user, 'manage');
  const { title, description, semester, credits, facultyId } = req.body;

  if (title) course.title = title;
  if (description) course.description = description;
  if (semester) course.semester = semester;
  if (credits !== undefined) course.credits = credits;

  if (facultyId !== undefined && req.user.role === 'admin') {
    if (!facultyId) {
      course.faculty = null;
    } else {
      const facultyUser = await User.findOne({ _id: facultyId, role: 'faculty' });
      if (!facultyUser) throw new AppError('Selected faculty member does not exist', 400);
      course.faculty = facultyUser._id;
    }
  }

  await course.save();
  const updated = await Course.findById(course._id)
    .populate('faculty', 'name email department')
    .populate('students', 'name email enrollmentId');

  res.json({ message: 'Course updated successfully', course: updated });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found', 404);

  const assignmentCount = await Assignment.countDocuments({ course: course._id });
  const submissionCount = await Submission.countDocuments({ course: course._id });
  if (submissionCount > 0) {
    throw new AppError(
      'Cannot delete course with graded or active student submissions. Remove submissions first or archive the course.',
      400
    );
  }
  if (assignmentCount > 0 && course.students.length > 0) {
    throw new AppError(
      'Cannot delete a course that has both enrolled students and active assignments.',
      400
    );
  }

  await Assignment.deleteMany({ course: course._id });
  await course.deleteOne();
  res.json({ message: 'Course deleted successfully' });
});

const enrollStudent = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found', 404);

  const targetStudentId =
    req.user.role === 'student' ? req.user._id.toString() : req.body.studentId;

  if (!targetStudentId) {
    throw new AppError('Student ID is required', 400);
  }

  const student = await User.findOne({ _id: targetStudentId, role: 'student' });
  if (!student) {
    throw new AppError('Student account not found', 404);
  }

  const alreadyEnrolled = course.students.some((id) => id.toString() === targetStudentId.toString());
  if (alreadyEnrolled) {
    throw new AppError('Student is already enrolled in this course', 409);
  }

  course.students.push(student._id);
  await course.save();

  await notifyUsers([student._id], {
    title: 'Course Enrollment Confirmed',
    message: `You are now enrolled in ${course.code} - ${course.title}.`,
    type: 'course'
  });

  const populated = await Course.findById(course._id)
    .populate('faculty', 'name email department')
    .populate('students', 'name email enrollmentId department');

  res.json({ message: 'Student enrolled successfully', course: populated });
});

const unenrollStudent = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found', 404);

  const studentId = req.params.studentId;
  course.students = course.students.filter((id) => id.toString() !== studentId);
  await course.save();

  const populated = await Course.findById(course._id)
    .populate('faculty', 'name email department')
    .populate('students', 'name email enrollmentId department');

  res.json({ message: 'Student removed from course', course: populated });
});

const addMaterial = asyncHandler(async (req, res) => {
  const course = await getAuthorizedCourse(req.params.id, req.user, 'manage');
  const { title, description, materialType, resourceUrl, content } = req.body;

  const allowedTypes = new Set(['video', 'pdf', 'note', 'link']);
  const safeType = allowedTypes.has(materialType) ? materialType : 'link';
  const filePath = req.file ? `/uploads/${req.file.filename}` : '';
  const fileOriginalName = req.file ? req.file.originalname : '';
  const cleanUrl = (resourceUrl || '').trim();
  const cleanContent = (content || '').trim();

  if (!cleanUrl && !filePath && !cleanContent) {
    throw new AppError('Provide a resource URL, upload a file, or enter note content', 400);
  }

  course.materials.push({
    title: (title || '').trim(),
    description: (description || '').trim(),
    materialType: filePath && safeType === 'link' ? 'pdf' : safeType,
    resourceUrl: cleanUrl,
    content: cleanContent,
    filePath,
    fileOriginalName,
    addedBy: req.user._id
  });
  await course.save();

  await notifyUsers(course.students, {
    title: `New ${safeType.toUpperCase()} in ${course.code}`,
    message: `${title} has been added to ${course.title}.`,
    type: 'course'
  });

  res.status(201).json({ message: 'Course material added', materials: course.materials });
});

const deleteMaterial = asyncHandler(async (req, res) => {
  const course = await getAuthorizedCourse(req.params.id, req.user, 'manage');
  const before = course.materials.length;
  course.materials = course.materials.filter(
    (m) => m._id.toString() !== req.params.materialId
  );
  if (course.materials.length === before) {
    throw new AppError('Material not found', 404);
  }
  await course.save();
  res.json({ message: 'Material removed', materials: course.materials });
});

module.exports = {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollStudent,
  unenrollStudent,
  addMaterial,
  deleteMaterial
};
