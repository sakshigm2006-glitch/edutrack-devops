const express = require('express');
const {
  getDashboardStats,
  getStudentProgress,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
} = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardStats);
router.get('/progress', getStudentProgress);
router.get('/progress/:studentId', getStudentProgress);
router.get('/notifications', getNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

module.exports = router;
