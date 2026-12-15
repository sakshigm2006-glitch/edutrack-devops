const Notification = require('../models/Notification');

/**
 * Create notifications for one or more user IDs without failing main flow.
 */
async function notifyUsers(userIds, { title, message, type = 'info' }) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean).map(String))];
  if (uniqueIds.length === 0) return;

  const docs = uniqueIds.map((user) => ({ user, title, message, type }));
  await Notification.insertMany(docs);
}

module.exports = { notifyUsers };
