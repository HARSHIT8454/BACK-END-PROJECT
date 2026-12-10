const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ALLOWED_BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'AIDS', 'OTHER'];

const resumeSchema = new mongoose.Schema(
  {
    filename: { type: String },
    originalName: { type: String },
    mimeType: { type: String },
    size: { type: Number },
    path: { type: String },
    uploadedAt: { type: Date }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false
    },
    role: {
      type: String,
      enum: {
        values: ['student', 'admin'],
        message: 'Role must be either student or admin'
      },
      default: 'student'
    },
    rollNumber: {
      type: String,
      trim: true,
      uppercase: true
    },
    branch: {
      type: String,
      enum: ALLOWED_BRANCHES,
      default: 'CSE'
    },
    batchYear: {
      type: Number,
      min: [2020, 'Batch year must be 2020 or later'],
      max: [2035, 'Batch year cannot exceed 2035'],
      default: 2026
    },
    cgpa: {
      type: Number,
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10'],
      default: 0
    },
    activeBacklogs: {
      type: Number,
      min: [0, 'Active backlogs cannot be negative'],
      max: [20, 'Active backlogs cannot exceed 20'],
      default: 0
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    skills: {
      type: [String],
      default: []
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: ''
    },
    githubUrl: {
      type: String,
      trim: true,
      default: ''
    },
    resume: {
      type: resumeSchema,
      default: null
    },
    isPlaced: {
      type: Boolean,
      default: false
    },
    placedCompany: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      }
    }
  }
);

userSchema.index(
  { rollNumber: 1 },
  { unique: true, partialFilterExpression: { rollNumber: { $type: 'string', $gt: '' } } }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = {
  User: mongoose.model('User', userSchema),
  ALLOWED_BRANCHES
};
