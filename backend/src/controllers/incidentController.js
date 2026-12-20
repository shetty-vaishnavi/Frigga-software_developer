const { Incident, SEVERITIES, STATUSES } = require('../models/Incident');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, cleanString } = require('../utils/sanitize');

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  severity: { severityRank: 1, createdAt: -1 },
  updated: { updatedAt: -1 },
};

/**
 * GET /api/incidents
 * Supports filtering by status, severity, environment, service, search text, sorting, and pagination.
 */
const listIncidents = asyncHandler(async (req, res) => {
  const filter = {};
  const status = cleanString(req.query.status);
  const severity = cleanString(req.query.severity);
  const environment = cleanString(req.query.environment);
  const service = cleanString(req.query.service);
  const search = cleanString(req.query.search);

  if (status && status !== 'all') {
    if (status === 'active') {
      filter.status = { $ne: 'Resolved' };
    } else if (!STATUSES.includes(status)) {
      throw new ApiError(400, `Invalid status filter: ${status}`);
    } else {
      filter.status = status;
    }
  }

  if (severity && severity !== 'all') {
    if (!SEVERITIES.includes(severity)) {
      throw new ApiError(400, `Invalid severity filter: ${severity}`);
    }
    filter.severity = severity;
  }

  if (environment && environment !== 'all') {
    filter.environment = environment;
  }

  if (service && service !== 'all') {
    filter.service = { $regex: `^${escapeRegex(service)}$`, $options: 'i' };
  }

  if (search) {
    const safePattern = escapeRegex(search);
    filter.$or = [
      { title: { $regex: safePattern, $options: 'i' } },
      { service: { $regex: safePattern, $options: 'i' } },
      { description: { $regex: safePattern, $options: 'i' } },
      { owner: { $regex: safePattern, $options: 'i' } },
      { rootCause: { $regex: safePattern, $options: 'i' } },
    ];
  }

  const sortKey = cleanString(req.query.sort) || 'newest';
  const sortOption = SORT_MAP[sortKey] || SORT_MAP.newest;

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Incident.find(filter).sort(sortOption).skip(skip).limit(limit),
    Incident.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

/**
 * GET /api/incidents/stats
 * Aggregates live operational metrics via a single MongoDB $facet pipeline.
 */
const getIncidentStats = asyncHandler(async (_req, res) => {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              openCount: {
                $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] },
              },
              criticalActiveCount: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$severity', 'SEV-1'] },
                        { $ne: ['$status', 'Resolved'] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              resolvedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
              },
              avgMttrMs: {
                $avg: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$status', 'Resolved'] },
                        { $ne: ['$resolvedAt', null] },
                      ],
                    },
                    { $subtract: ['$resolvedAt', '$createdAt'] },
                    null,
                  ],
                },
              },
            },
          },
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ],
        bySeverity: [
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        topServices: [
          {
            $group: {
              _id: '$service',
              total: { $sum: 1 },
              active: {
                $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] },
              },
            },
          },
          { $sort: { active: -1, total: -1, _id: 1 } },
          { $limit: 5 },
        ],
        openActionItems: [
          { $unwind: '$actionItems' },
          { $match: { 'actionItems.completed': false } },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const rawSummary = result.summary[0] || {
    total: 0,
    openCount: 0,
    criticalActiveCount: 0,
    resolvedCount: 0,
    avgMttrMs: null,
  };

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of result.byStatus) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  const bySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  for (const row of result.bySeverity) {
    if (row._id in bySeverity) bySeverity[row._id] = row.count;
  }

  const avgMttrMinutes =
    rawSummary.avgMttrMs !== null && rawSummary.avgMttrMs !== undefined
      ? Math.max(1, Math.round(rawSummary.avgMttrMs / 60000))
      : null;

  res.json({
    success: true,
    data: {
      total: rawSummary.total,
      openCount: rawSummary.openCount,
      criticalActiveCount: rawSummary.criticalActiveCount,
      resolvedCount: rawSummary.resolvedCount,
      avgMttrMinutes,
      openActionItems: result.openActionItems[0]?.count || 0,
      byStatus,
      bySeverity,
      topServices: result.topServices.map((s) => ({
        service: s._id,
        total: s.total,
        active: s.active,
      })),
    },
  });
});

/**
 * GET /api/incidents/:id
 */
const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }
  res.json({ success: true, data: incident });
});

/**
 * POST /api/incidents
 */
const createIncident = asyncHandler(async (req, res) => {
  const payload = req.validatedBody;
  const incident = new Incident({
    ...payload,
    status: 'Open',
    timeline: [
      {
        type: 'created',
        message: `Incident reported on ${payload.service} (${payload.environment}) with severity ${payload.severity}.`,
        author: payload.owner,
      },
    ],
  });

  await incident.save();
  res.status(201).json({ success: true, data: incident });
});

/**
 * PATCH /api/incidents/:id
 */
const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const updates = req.validatedBody;
  const previousStatus = incident.status;
  const previousSeverity = incident.severity;

  Object.assign(incident, updates);

  if (updates.status && updates.status !== previousStatus) {
    if (updates.status === 'Resolved') {
      incident.resolvedAt = new Date();
    } else if (previousStatus === 'Resolved') {
      incident.resolvedAt = null;
    }

    const noteSuffix = req.statusNote ? ` — ${req.statusNote}` : '';
    incident.timeline.push({
      type: 'status_change',
      message: `Status changed from ${previousStatus} to ${updates.status}${noteSuffix}`,
      author: updates.owner || incident.owner,
    });
  }

  if (updates.severity && updates.severity !== previousSeverity) {
    incident.timeline.push({
      type: 'note',
      message: `Severity updated from ${previousSeverity} to ${updates.severity}.`,
      author: updates.owner || incident.owner,
    });
  }

  await incident.save();
  res.json({ success: true, data: incident });
});

/**
 * DELETE /api/incidents/:id
 */
const deleteIncident = asyncHandler(async (req, res) => {
  const deleted = await Incident.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Incident not found');
  }
  res.json({ success: true, message: 'Incident deleted successfully', data: { id: deleted._id } });
});

/**
 * POST /api/incidents/:id/timeline
 */
const addTimelineNote = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  incident.timeline.push({
    type: 'note',
    message: req.validatedBody.message,
    author: req.validatedBody.author,
  });

  await incident.save();
  res.status(201).json({ success: true, data: incident });
});

/**
 * POST /api/incidents/:id/action-items
 */
const addActionItem = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  incident.actionItems.push({
    title: req.validatedBody.title,
    owner: req.validatedBody.owner,
    completed: false,
  });

  incident.timeline.push({
    type: 'action_item',
    message: `Added follow-up action item: "${req.validatedBody.title}" (${req.validatedBody.owner}).`,
    author: incident.owner,
  });

  await incident.save();
  res.status(201).json({ success: true, data: incident });
});

/**
 * PATCH /api/incidents/:id/action-items/:itemId
 */
const toggleActionItem = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const item = incident.actionItems.id(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Action item not found');
  }

  if (typeof req.body?.completed === 'boolean') {
    item.completed = req.body.completed;
  } else {
    item.completed = !item.completed;
  }
  item.completedAt = item.completed ? new Date() : null;

  await incident.save();
  res.json({ success: true, data: incident });
});

/**
 * DELETE /api/incidents/:id/action-items/:itemId
 */
const deleteActionItem = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const item = incident.actionItems.id(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Action item not found');
  }

  item.deleteOne();
  await incident.save();
  res.json({ success: true, data: incident });
});

module.exports = {
  listIncidents,
  getIncidentStats,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
  addTimelineNote,
  addActionItem,
  toggleActionItem,
  deleteActionItem,
};
