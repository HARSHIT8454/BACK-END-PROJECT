const mongoose = require('mongoose');
const { ALLOWED_BRANCHES } = require('./User');

const jdFileSchema = new mongoose.Schema(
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

const driveSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters']
    },
    role: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: [120, 'Job role cannot exceed 120 characters']
    },
    jobType: {
      type: String,
      enum: ['Full-Time', 'Internship', 'Internship + PPO'],
      default: 'Full-Time'
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true
    },
    ctcLpa: {
      type: Number,
      required: [true, 'CTC (LPA) is required'],
      min: [0, 'CTC cannot be negative']
    },
    stipendPerMonth: {
      type: Number,
      min: [0, 'Stipend cannot be negative'],
      default: 0
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [15, 'Description must be at least 15 characters']
    },
    eligibility: {
      minCgpa: {
        type: Number,
        min: [0, 'Minimum CGPA cannot be negative'],
        max: [10, 'Minimum CGPA cannot exceed 10'],
        default: 0
      },
      maxBacklogs: {
        type: Number,
        min: [0, 'Max backlogs cannot be negative'],
        default: 0
      },
      allowedBranches: {
        type: [String],
        enum: ALLOWED_BRANCHES,
        default: ['CSE', 'IT', 'ECE', 'AIDS']
      },
      allowedBatches: {
        type: [Number],
        default: [2026]
      }
    },
    selectionRounds: {
      type: [String],
      default: ['Resume Shortlisting', 'Online Assessment', 'Technical Interview', 'HR Interview']
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required']
    },
    driveDate: {
      type: Date
    },
    status: {
      type: String,
      enum: ['open', 'closed', 'completed'],
      default: 'open'
    },
    jdFile: {
      type: jdFileSchema,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

driveSchema.index({ status: 1, deadline: 1 });
driveSchema.index({ companyName: 'text', role: 'text', location: 'text' });

module.exports = mongoose.model('Drive', driveSchema);
