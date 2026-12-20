import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ENVIRONMENT_OPTIONS, SEVERITY_OPTIONS, STATUS_OPTIONS } from '../utils/formatters';

const INITIAL_FORM = {
  title: '',
  service: '',
  environment: 'production',
  severity: 'SEV-2',
  status: 'Open',
  owner: '',
  description: '',
  rootCause: '',
  resolutionSummary: '',
};

export default function IncidentModal({ isOpen, mode = 'create', initialData, onClose, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialData) {
      setForm({
        title: initialData.title || '',
        service: initialData.service || '',
        environment: initialData.environment || 'production',
        severity: initialData.severity || 'SEV-3',
        status: initialData.status || 'Open',
        owner: initialData.owner || '',
        description: initialData.description || '',
        rootCause: initialData.rootCause || '',
        resolutionSummary: initialData.resolutionSummary || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [isOpen, mode, initialData]);

  if (!isOpen) return null;

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 5) {
      next.title = 'Title must be at least 5 characters.';
    }
    if (form.service.trim().length < 2) {
      next.service = 'Service name must be at least 2 characters.';
    }
    if (form.description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setErrors({});

    try {
      const payload = {
        title: form.title.trim(),
        service: form.service.trim(),
        environment: form.environment,
        severity: form.severity,
        owner: form.owner.trim() || 'On-Call Engineer',
        description: form.description.trim(),
        rootCause: form.rootCause.trim(),
      };

      if (mode === 'edit') {
        payload.status = form.status;
        payload.resolutionSummary = form.resolutionSummary.trim();
      }

      await onSubmit(payload);
    } catch (err) {
      if (Array.isArray(err.details)) {
        const mapped = {};
        err.details.forEach((d) => {
          mapped[d.field] = d.message;
        });
        setErrors(mapped);
      } else {
        setErrors({ form: err.message || 'Unable to save incident.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="incident-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="incident-modal-title">
              {mode === 'edit' ? 'Edit Incident' : 'Report New Incident'}
            </h2>
            <p className="modal-subtitle">
              {mode === 'edit'
                ? 'Update severity, root cause analysis, or resolution summary.'
                : 'Log service impact clearly so responders can triage faster.'}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          {errors.form && <div className="alert-error">{errors.form}</div>}

          <div className="form-group">
            <label htmlFor="inc-title">Title *</label>
            <input
              id="inc-title"
              type="text"
              className={`input ${errors.title ? 'input-invalid' : ''}`}
              placeholder="e.g., Payment gateway returning HTTP 502 spikes"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="inc-service">Affected Service *</label>
              <input
                id="inc-service"
                type="text"
                className={`input ${errors.service ? 'input-invalid' : ''}`}
                placeholder="e.g., api-gateway"
                value={form.service}
                onChange={(e) => updateField('service', e.target.value)}
              />
              {errors.service && <span className="field-error">{errors.service}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="inc-owner">Owner</label>
              <input
                id="inc-owner"
                type="text"
                className="input"
                placeholder="On-Call Engineer"
                value={form.owner}
                onChange={(e) => updateField('owner', e.target.value)}
              />
            </div>
          </div>

          <div className={`form-row ${mode === 'edit' ? 'form-row-3' : ''}`}>
            <div className="form-group">
              <label htmlFor="inc-severity">Severity</label>
              <select
                id="inc-severity"
                className="select full-width"
                value={form.severity}
                onChange={(e) => updateField('severity', e.target.value)}
              >
                {SEVERITY_OPTIONS.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="inc-env">Environment</label>
              <select
                id="inc-env"
                className="select full-width"
                value={form.environment}
                onChange={(e) => updateField('environment', e.target.value)}
              >
                {ENVIRONMENT_OPTIONS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'edit' && (
              <div className="form-group">
                <label htmlFor="inc-status">Status</label>
                <select
                  id="inc-status"
                  className="select full-width"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="inc-description">Impact &amp; Description *</label>
            <textarea
              id="inc-description"
              rows={3}
              className={`textarea ${errors.description ? 'input-invalid' : ''}`}
              placeholder="Describe what users or services are experiencing..."
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="inc-rootcause">Root Cause (optional)</label>
            <textarea
              id="inc-rootcause"
              rows={2}
              className="textarea"
              placeholder="Capture suspected or confirmed root cause..."
              value={form.rootCause}
              onChange={(e) => updateField('rootCause', e.target.value)}
            />
          </div>

          {mode === 'edit' && (
            <div className="form-group">
              <label htmlFor="inc-resolution">Resolution Summary</label>
              <textarea
                id="inc-resolution"
                rows={2}
                className="textarea"
                placeholder="How was the incident mitigated or resolved?"
                value={form.resolutionSummary}
                onChange={(e) => updateField('resolutionSummary', e.target.value)}
              />
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : mode === 'edit'
                  ? 'Save Changes'
                  : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
