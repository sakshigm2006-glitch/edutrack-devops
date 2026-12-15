const Course = require('../models/Course');
const { AppError } = require('../middleware/errorMiddleware');

/**
 * Load a course and verify whether the requesting user is authorized to manage or view it.
 */
async function getAuthorizedCourse(courseId, user, mode = 'view') {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Course not found', 404);
  }

  if (user.role === 'admin') {
    return course;
  }

  if (user.role === 'faculty') {
    const isAssigned = course.faculty && course.faculty.toString() === user._id.toString();
    if (!isAssigned) {
      throw new AppError('You are not assigned as faculty for this course', 403);
    }
    return course;
  }

  // Student checks
  if (mode === 'manage') {
    throw new AppError('Students cannot manage courses', 403);
  }

  const isEnrolled = course.students.some((id) => id.toString() === user._id.toString());
  if (!isEnrolled) {
    throw new AppError('You are not enrolled in this course', 403);
  }
  return course;
}

module.exports = { getAuthorizedCourse };
