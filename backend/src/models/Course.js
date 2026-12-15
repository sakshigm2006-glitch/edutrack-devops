const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    materialType: {
      type: String,
      enum: ['video', 'pdf', 'note', 'link'],
      default: 'link'
    },
    resourceUrl: { type: String, trim: true, default: '' },
    content: { type: String, trim: true, default: '' },
    filePath: { type: String, default: '' },
    fileOriginalName: { type: String, default: '' },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Course code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [20, 'Course code cannot exceed 20 characters']
    },
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      maxlength: [120, 'Course title cannot exceed 120 characters']
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true
    },
    semester: {
      type: String,
      trim: true,
      default: 'Semester V'
    },
    credits: {
      type: Number,
      default: 4,
      min: 1,
      max: 10
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    materials: [materialSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);
