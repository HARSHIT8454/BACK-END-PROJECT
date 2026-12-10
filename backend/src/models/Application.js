const mongoose = require('mongoose');

const APPLICATION_STATUSES = [
  'Applied',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn'
];

const applicationSchema = new mongoose.Schema(
  {
    drive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Drive',
      required: [true, 'Drive reference is required']
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required']
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Applied'
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: [1000, 'Cover note cannot exceed 1000 characters'],
      default: ''
    },
    resumeSnapshot: {
      filename: { type: String },
      originalName: { type: String },
      path: { type: String }
    },
    interviewSchedule: {
      roundName: { type: String, trim: true, default: '' },
      dateTime: { type: Date },
      venueOrLink: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' }
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: [500, 'Remarks cannot exceed 500 characters'],
      default: ''
    },
    statusHistory: [
      {
        status: { type: String, enum: APPLICATION_STATUSES, required: true },
        updatedAt: { type: Date, default: Date.now },
        note: { type: String, default: '' }
      }
    ]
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

applicationSchema.index({ drive: 1, student: 1 }, { unique: true });
applicationSchema.index({ student: 1, createdAt: -1 });
applicationSchema.index({ drive: 1, status: 1 });

module.exports = {
  Application: mongoose.model('Application', applicationSchema),
  APPLICATION_STATUSES
};
