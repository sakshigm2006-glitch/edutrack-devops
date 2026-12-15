const express = require('express');
const { body } = require('express-validator');
const {
  markAttendance,
  updateAttendanceRecord,
  getCourseAttendance,
  getMyAttendance
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', authorize('student'), getMyAttendance);
router.get('/course/:courseId', authorize('faculty', 'admin'), getCourseAttendance);

router.post(
  '/',
  authorize('faculty', 'admin'),
  [
    body('courseId').notEmpty().withMessage('Course is required'),
    body('date')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Date must be in YYYY-MM-DD format'),
    body('records').isArray({ min: 1 }).withMessage('At least one student attendance record is required')
  ],
  handleValidation,
  markAttendance
);

router.put('/:id', authorize('faculty', 'admin'), updateAttendanceRecord);

module.exports = router;
