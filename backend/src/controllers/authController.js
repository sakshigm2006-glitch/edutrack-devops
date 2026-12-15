const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'edutrack_dev_fallback_secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    enrollmentId: user.enrollmentId,
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, enrollmentId } = req.body;

  // Public registration allows student or faculty only (admin accounts are seeded/managed by admins)
  const safeRole = role === 'faculty' ? 'faculty' : 'student';

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: safeRole,
    department: department || 'AIML & CSE',
    enrollmentId: enrollmentId || ''
  });

  const token = generateToken(user);
  res.status(201).json({
    message: 'Registration successful',
    token,
    user: sanitizeUser(user)
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is deactivated. Contact administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateToken(user);
  res.json({
    message: 'Login successful',
    token,
    user: sanitizeUser(user)
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, department, enrollmentId } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found', 404);

  if (name) user.name = name;
  if (department !== undefined) user.department = department;
  if (enrollmentId !== undefined) user.enrollmentId = enrollmentId;

  await user.save();
  res.json({ message: 'Profile updated', user: sanitizeUser(user) });
});

module.exports = { register, login, getMe, updateProfile };
