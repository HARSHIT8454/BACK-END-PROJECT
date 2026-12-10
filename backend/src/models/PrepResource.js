const mongoose = require('mongoose');

const prepResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    roundType: {
      type: String,
      enum: [
        'Online Assessment',
        'Technical Interview',
        'HR Interview',
        'System Design',
        'Complete Experience'
      ],
      default: 'Complete Experience'
    },
    content: {
      type: String,
      required: [true, 'Experience/notes content is required'],
      trim: true,
      minlength: [20, 'Content must be at least 20 characters']
    },
    tips: {
      type: [String],
      default: []
    },
    tags: {
      type: [String],
      default: []
    },
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    author: {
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

prepResourceSchema.index({ companyName: 1, roundType: 1 });

module.exports = mongoose.model('PrepResource', prepResourceSchema);
