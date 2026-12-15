const User = require('../models/User');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

const listUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role && ['student', 'faculty', 'admin'].includes(role)) {
    filter.role = role;
  }
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { enrollmentId: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ users });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, enrollmentId } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('Email already registered', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: ['student', 'faculty', 'admin'].includes(role) ? role : 'student',
    department: department || 'AIML & CSE',
    enrollmentId: enrollmentId || ''
  });

  res.status(201).json({
    message: 'User created successfully',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      enrollmentId: user.enrollmentId,
      isActive: user.isActive
    }
  });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot deactivate your own admin account', 400);
  }

  user.isActive = !user.isActive;
  await user.save();
  res.json({
    message: `User ${user.isActive ? 'activated' : 'deactivated'}`,
    user
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot delete your own admin account', 400);
  }

  await user.deleteOne();
  res.json({ message: 'User deleted successfully' });
});

module.exports = { listUsers, createUser, toggleUserStatus, deleteUser };
