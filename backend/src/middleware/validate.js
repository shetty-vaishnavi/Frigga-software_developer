const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { SEVERITIES, STATUSES, ENVIRONMENTS } = require('../models/Incident');
const { cleanString } = require('../utils/sanitize');

function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid identifier format for "${paramName}"`));
    }
    return next();
  };
}

function validateCreateIncident(req, _res, next) {
  const errors = [];
  const body = req.body || {};

  const title = cleanString(body.title);
  const service = cleanString(body.service);
  const description = cleanString(body.description);
  const environment = body.environment ? cleanString(body.environment) : 'production';
  const severity = body.severity ? cleanString(body.severity) : 'SEV-3';
  const owner = body.owner ? cleanString(body.owner) : 'On-Call Engineer';
  const rootCause = body.rootCause ? cleanString(body.rootCause) : '';

  if (title.length < 5 || title.length > 140) {
    errors.push({ field: 'title', message: 'Title must be between 5 and 140 characters' });
  }
  if (service.length < 2 || service.length > 60) {
    errors.push({ field: 'service', message: 'Service name must be between 2 and 60 characters' });
  }
  if (description.length < 10 || description.length > 2000) {
    errors.push({
      field: 'description',
      message: 'Description must be between 10 and 2000 characters',
    });
  }
  if (!ENVIRONMENTS.includes(environment)) {
    errors.push({
      field: 'environment',
      message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}`,
    });
  }
  if (!SEVERITIES.includes(severity)) {
    errors.push({
      field: 'severity',
      message: `Severity must be one of: ${SEVERITIES.join(', ')}`,
    });
  }
  if (owner.length > 80) {
    errors.push({ field: 'owner', message: 'Owner name cannot exceed 80 characters' });
  }
  if (rootCause.length > 2000) {
    errors.push({ field: 'rootCause', message: 'Root cause cannot exceed 2000 characters' });
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }

  req.validatedBody = {
    title,
    service,
    description,
    environment,
    severity,
    owner: owner || 'On-Call Engineer',
    rootCause,
  };
  return next();
}

function validateUpdateIncident(req, _res, next) {
  const errors = [];
  const body = req.body || {};
  const updates = {};

  if (body.title !== undefined) {
    const title = cleanString(body.title);
    if (title.length < 5 || title.length > 140) {
      errors.push({ field: 'title', message: 'Title must be between 5 and 140 characters' });
    } else {
      updates.title = title;
    }
  }

  if (body.service !== undefined) {
    const service = cleanString(body.service);
    if (service.length < 2 || service.length > 60) {
      errors.push({ field: 'service', message: 'Service name must be between 2 and 60 characters' });
    } else {
      updates.service = service;
    }
  }

  if (body.description !== undefined) {
    const description = cleanString(body.description);
    if (description.length < 10 || description.length > 2000) {
      errors.push({
        field: 'description',
        message: 'Description must be between 10 and 2000 characters',
      });
    } else {
      updates.description = description;
    }
  }

  if (body.environment !== undefined) {
    const environment = cleanString(body.environment);
    if (!ENVIRONMENTS.includes(environment)) {
      errors.push({
        field: 'environment',
        message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}`,
      });
    } else {
      updates.environment = environment;
    }
  }

  if (body.severity !== undefined) {
    const severity = cleanString(body.severity);
    if (!SEVERITIES.includes(severity)) {
      errors.push({
        field: 'severity',
        message: `Severity must be one of: ${SEVERITIES.join(', ')}`,
      });
    } else {
      updates.severity = severity;
    }
  }

  if (body.status !== undefined) {
    const status = cleanString(body.status);
    if (!STATUSES.includes(status)) {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${STATUSES.join(', ')}`,
      });
    } else {
      updates.status = status;
    }
  }

  if (body.owner !== undefined) {
    const owner = cleanString(body.owner);
    if (owner.length > 80) {
      errors.push({ field: 'owner', message: 'Owner name cannot exceed 80 characters' });
    } else {
      updates.owner = owner || 'On-Call Engineer';
    }
  }

  if (body.rootCause !== undefined) {
    const rootCause = cleanString(body.rootCause);
    if (rootCause.length > 2000) {
      errors.push({ field: 'rootCause', message: 'Root cause cannot exceed 2000 characters' });
    } else {
      updates.rootCause = rootCause;
    }
  }

  if (body.resolutionSummary !== undefined) {
    const resolutionSummary = cleanString(body.resolutionSummary);
    if (resolutionSummary.length > 2000) {
      errors.push({
        field: 'resolutionSummary',
        message: 'Resolution summary cannot exceed 2000 characters',
      });
    } else {
      updates.resolutionSummary = resolutionSummary;
    }
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }

  if (Object.keys(updates).length === 0) {
    return next(new ApiError(400, 'No valid fields provided for update'));
  }

  req.validatedBody = updates;
  req.statusNote = cleanString(body.note);
  return next();
}

function validateTimelineNote(req, _res, next) {
  const message = cleanString(req.body?.message);
  const author = cleanString(req.body?.author) || 'On-Call Engineer';
  const errors = [];

  if (message.length < 2 || message.length > 500) {
    errors.push({
      field: 'message',
      message: 'Timeline note must be between 2 and 500 characters',
    });
  }
  if (author.length > 80) {
    errors.push({ field: 'author', message: 'Author name cannot exceed 80 characters' });
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }

  req.validatedBody = { message, author };
  return next();
}

function validateActionItem(req, _res, next) {
  const title = cleanString(req.body?.title);
  const owner = cleanString(req.body?.owner) || 'Unassigned';
  const errors = [];

  if (title.length < 3 || title.length > 200) {
    errors.push({
      field: 'title',
      message: 'Action item title must be between 3 and 200 characters',
    });
  }
  if (owner.length > 80) {
    errors.push({ field: 'owner', message: 'Owner name cannot exceed 80 characters' });
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }

  req.validatedBody = { title, owner };
  return next();
}

module.exports = {
  validateObjectId,
  validateCreateIncident,
  validateUpdateIncident,
  validateTimelineNote,
  validateActionItem,
};
