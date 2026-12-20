const mongoose = require('mongoose');

const SEVERITIES = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'];
const STATUSES = ['Open', 'Investigating', 'Mitigated', 'Resolved'];
const ENVIRONMENTS = ['production', 'staging', 'development'];
const TIMELINE_TYPES = ['created', 'status_change', 'note', 'action_item'];

const SEVERITY_RANK = {
  'SEV-1': 1,
  'SEV-2': 2,
  'SEV-3': 3,
  'SEV-4': 4,
};

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: TIMELINE_TYPES,
      default: 'note',
    },
    message: {
      type: String,
      required: [true, 'Timeline message is required'],
      trim: true,
      maxlength: [500, 'Timeline message cannot exceed 500 characters'],
    },
    author: {
      type: String,
      trim: true,
      default: 'On-Call Engineer',
      maxlength: [80, 'Author name cannot exceed 80 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const actionItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Action item title is required'],
      trim: true,
      minlength: [3, 'Action item title must be at least 3 characters'],
      maxlength: [200, 'Action item title cannot exceed 200 characters'],
    },
    owner: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: [80, 'Owner name cannot exceed 80 characters'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [60, 'Service name cannot exceed 60 characters'],
    },
    environment: {
      type: String,
      enum: {
        values: ENVIRONMENTS,
        message: 'Environment must be production, staging, or development',
      },
      default: 'production',
    },
    severity: {
      type: String,
      enum: {
        values: SEVERITIES,
        message: 'Severity must be SEV-1, SEV-2, SEV-3, or SEV-4',
      },
      default: 'SEV-3',
    },
    severityRank: {
      type: Number,
      min: 1,
      max: 4,
      default: 3,
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be Open, Investigating, Mitigated, or Resolved',
      },
      default: 'Open',
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    owner: {
      type: String,
      trim: true,
      default: 'On-Call Engineer',
      maxlength: [80, 'Owner name cannot exceed 80 characters'],
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Root cause cannot exceed 2000 characters'],
    },
    resolutionSummary: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Resolution summary cannot exceed 2000 characters'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    actionItems: {
      type: [actionItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for common dashboard filtering and sorting queries
incidentSchema.index({ status: 1, severityRank: 1, createdAt: -1 });
incidentSchema.index({ service: 1, environment: 1 });
incidentSchema.index({ createdAt: -1 });

// Keep numeric severityRank synchronized for accurate sorting
incidentSchema.pre('validate', function syncSeverityRank(next) {
  if (this.severity && SEVERITY_RANK[this.severity]) {
    this.severityRank = SEVERITY_RANK[this.severity];
  }
  next();
});

// Virtual duration in minutes (resolvedAt - createdAt)
incidentSchema.virtual('durationMinutes').get(function getDurationMinutes() {
  if (!this.createdAt) return null;
  const end = this.resolvedAt ? new Date(this.resolvedAt) : null;
  if (!end) return null;
  const diffMs = end.getTime() - new Date(this.createdAt).getTime();
  return Math.max(1, Math.round(diffMs / 60000));
});

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = {
  Incident,
  SEVERITIES,
  STATUSES,
  ENVIRONMENTS,
  TIMELINE_TYPES,
  SEVERITY_RANK,
};
