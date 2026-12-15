const express = require('express');
const { body } = require('express-validator');
const {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollStudent,
  unenrollStudent,
  addMaterial,
  deleteMaterial
} = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { uploadSubmissionFile } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', listCourses);
router.get('/:id', getCourseById);

router.post(
  '/',
  authorize('admin'),
  [
    body('code').trim().notEmpty().withMessage('Course code is required'),
    body('title').trim().notEmpty().withMessage('Course title is required'),
    body('description').trim().notEmpty().withMessage('Course description is required')
  ],
  handleValidation,
  createCourse
);

router.put('/:id', authorize('admin', 'faculty'), updateCourse);
router.delete('/:id', authorize('admin'), deleteCourse);

router.post('/:id/enroll', authorize('admin', 'student'), enrollStudent);
router.delete('/:id/enroll/:studentId', authorize('admin'), unenrollStudent);

router.post(
  '/:id/materials',
  authorize('admin', 'faculty'),
  uploadSubmissionFile.single('file'),
  [body('title').trim().notEmpty().withMessage('Material title is required')],
  handleValidation,
  addMaterial
);

router.delete('/:id/materials/:materialId', authorize('admin', 'faculty'), deleteMaterial);

module.exports = router;
