const express = require('express');
const { body } = require('express-validator');
const {
  listAssignments,
  createAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  evaluateSubmission
} = require('../controllers/assignmentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { uploadSubmissionFile } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', listAssignments);

router.post(
  '/',
  authorize('faculty', 'admin'),
  [
    body('courseId').notEmpty().withMessage('Course is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('deadline').notEmpty().withMessage('Deadline is required'),
    body('maxMarks').isFloat({ min: 1 }).withMessage('Max marks must be at least 1')
  ],
  handleValidation,
  createAssignment
);

router.post(
  '/:id/submit',
  authorize('student'),
  uploadSubmissionFile.single('file'),
  submitAssignment
);

router.get('/:id/submissions', authorize('faculty', 'admin'), getAssignmentSubmissions);

router.put(
  '/submissions/:submissionId/evaluate',
  authorize('faculty', 'admin'),
  [body('marks').isNumeric().withMessage('Numeric marks are required')],
  handleValidation,
  evaluateSubmission
);

module.exports = router;
