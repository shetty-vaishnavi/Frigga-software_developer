const express = require('express');
const {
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
} = require('../controllers/incidentController');
const {
  validateObjectId,
  validateCreateIncident,
  validateUpdateIncident,
  validateTimelineNote,
  validateActionItem,
} = require('../middleware/validate');

const router = express.Router();

// Note: /stats must be registered before /:id so Express doesn't treat "stats" as an ID.
router.get('/stats', getIncidentStats);

router.route('/')
  .get(listIncidents)
  .post(validateCreateIncident, createIncident);

router.route('/:id')
  .get(validateObjectId('id'), getIncidentById)
  .patch(validateObjectId('id'), validateUpdateIncident, updateIncident)
  .delete(validateObjectId('id'), deleteIncident);

router.post(
  '/:id/timeline',
  validateObjectId('id'),
  validateTimelineNote,
  addTimelineNote
);

router.post(
  '/:id/action-items',
  validateObjectId('id'),
  validateActionItem,
  addActionItem
);

router.route('/:id/action-items/:itemId')
  .patch(validateObjectId('id'), validateObjectId('itemId'), toggleActionItem)
  .delete(validateObjectId('id'), validateObjectId('itemId'), deleteActionItem);

module.exports = router;
