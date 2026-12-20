import { useState } from 'react';
import {
  CheckSquare,
  Copy,
  Download,
  Pencil,
  Plus,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  STATUS_META,
  STATUS_OPTIONS,
  formatDateTime,
  formatDuration,
  shortIncidentId,
} from '../utils/formatters';
import { buildPostmortemMarkdown, downloadMarkdownFile } from '../utils/postmortem';

export default function IncidentDetail({
  incident,
  onClose,
  onEdit,
  onDeleteRequest,
  onStatusChange,
  onAddNote,
  onAddActionItem,
  onToggleActionItem,
  onDeleteActionItem,
  onNotify,
}) {
  const [noteMessage, setNoteMessage] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskOwner, setTaskOwner] = useState('');
  const [busy, setBusy] = useState(false);

  if (!incident) return null;

  const sortedTimeline = (incident.timeline || [])
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handleStatusClick = async (nextStatus) => {
    if (nextStatus === incident.status || busy) return;
    setBusy(true);
    try {
      await onStatusChange(incident._id, nextStatus);
    } finally {
      setBusy(false);
    }
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (noteMessage.trim().length < 2) return;
    setBusy(true);
    try {
      await onAddNote(incident._id, {
        message: noteMessage.trim(),
        author: noteAuthor.trim() || incident.owner || 'On-Call Engineer',
      });
      setNoteMessage('');
    } finally {
      setBusy(false);
    }
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    if (taskTitle.trim().length < 3) return;
    setBusy(true);
    try {
      await onAddActionItem(incident._id, {
        title: taskTitle.trim(),
        owner: taskOwner.trim() || incident.owner || 'Unassigned',
      });
      setTaskTitle('');
      setTaskOwner('');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyMarkdown = async () => {
    const md = buildPostmortemMarkdown(incident);
    try {
      await navigator.clipboard.writeText(md);
      onNotify('Postmortem Markdown copied to clipboard.', 'success');
    } catch {
      onNotify('Clipboard unavailable — use Download MD instead.', 'error');
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildPostmortemMarkdown(incident);
    downloadMarkdownFile(`${shortIncidentId(incident._id).toLowerCase()}-postmortem.md`, md);
    onNotify('Postmortem Markdown downloaded.', 'success');
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="detail-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Incident details"
      >
        <div className="drawer-header">
          <div className="drawer-badges">
            <span className="incident-id">{shortIncidentId(incident._id)}</span>
            <span className={`badge badge-sev ${incident.severity.toLowerCase()}`}>
              {incident.severity}
            </span>
            <span className={`badge badge-status ${STATUS_META[incident.status]?.className || ''}`}>
              {incident.status}
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <h2 className="drawer-title">{incident.title}</h2>

          <div className="drawer-toolbar">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(incident)}>
              <Pencil size={14} /> Edit
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyMarkdown}>
              <Copy size={14} /> Copy Postmortem
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadMarkdown}>
              <Download size={14} /> Export .md
            </button>
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => onDeleteRequest(incident)}
            >
              <Trash2 size={14} /> Delete
            </button>
          </div>

          <div className="meta-grid">
            <div className="meta-item">
              <span className="meta-label">Service</span>
              <code className="service-code">{incident.service}</code>
            </div>
            <div className="meta-item">
              <span className="meta-label">Environment</span>
              <span className={`env-tag env-${incident.environment}`}>{incident.environment}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Owner</span>
              <span>{incident.owner || 'On-Call Engineer'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">MTTR / Created</span>
              <span>
                {incident.durationMinutes
                  ? formatDuration(incident.durationMinutes)
                  : formatDateTime(incident.createdAt)}
              </span>
            </div>
          </div>

          <section className="drawer-section">
            <h3 className="section-heading">Lifecycle Status</h3>
            <div className="status-switcher">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={busy}
                  className={`status-step ${incident.status === status ? 'status-step-active' : ''}`}
                  onClick={() => handleStatusClick(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </section>

          <section className="drawer-section">
            <h3 className="section-heading">Impact &amp; Description</h3>
            <p className="detail-copy">{incident.description}</p>
          </section>

          <section className="drawer-section">
            <h3 className="section-heading">Root Cause</h3>
            <p className={incident.rootCause ? 'detail-copy' : 'muted-copy'}>
              {incident.rootCause || 'Not documented yet. Click Edit to capture root cause findings.'}
            </p>
          </section>

          <section className="drawer-section">
            <h3 className="section-heading">Resolution Summary</h3>
            <p className={incident.resolutionSummary ? 'detail-copy' : 'muted-copy'}>
              {incident.resolutionSummary || 'Pending resolution notes.'}
            </p>
          </section>

          <section className="drawer-section">
            <h3 className="section-heading">
              Follow-up Action Items ({incident.actionItems?.length || 0})
            </h3>
            <form className="inline-add-form" onSubmit={handleTaskSubmit}>
              <input
                type="text"
                className="input"
                placeholder="Add remediation task..."
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
              <input
                type="text"
                className="input owner-input"
                placeholder="Owner"
                value={taskOwner}
                onChange={(e) => setTaskOwner(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={busy || taskTitle.trim().length < 3}
              >
                <Plus size={14} /> Add
              </button>
            </form>

            {incident.actionItems?.length > 0 ? (
              <ul className="action-list">
                {incident.actionItems.map((item) => (
                  <li key={item._id} className={`action-item ${item.completed ? 'completed' : ''}`}>
                    <button
                      type="button"
                      className="check-btn"
                      onClick={() => onToggleActionItem(incident._id, item._id, !item.completed)}
                      aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {item.completed ? <CheckSquare size={17} /> : <Square size={17} />}
                    </button>
                    <div className="action-text">
                      <span>{item.title}</span>
                      <small>Owner: {item.owner || 'Unassigned'}</small>
                    </div>
                    <button
                      type="button"
                      className="icon-btn subtle-danger"
                      onClick={() => onDeleteActionItem(incident._id, item._id)}
                      aria-label="Delete action item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-copy">No follow-up action items added yet.</p>
            )}
          </section>

          <section className="drawer-section">
            <h3 className="section-heading">Timeline ({sortedTimeline.length})</h3>
            <form className="inline-note-form" onSubmit={handleNoteSubmit}>
              <input
                type="text"
                className="input"
                placeholder="Post an investigation update..."
                value={noteMessage}
                onChange={(e) => setNoteMessage(e.target.value)}
              />
              <input
                type="text"
                className="input owner-input"
                placeholder="Your name"
                value={noteAuthor}
                onChange={(e) => setNoteAuthor(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={busy || noteMessage.trim().length < 2}
              >
                <Send size={14} /> Post
              </button>
            </form>

            <ul className="timeline-list">
              {sortedTimeline.map((entry, idx) => (
                <li key={entry._id || idx} className={`timeline-item type-${entry.type || 'note'}`}>
                  <span className="timeline-dot" />
                  <div className="timeline-content">
                    <p>{entry.message}</p>
                    <div className="timeline-meta">
                      <span>{entry.author || 'On-Call Engineer'}</span>
                      <span>&bull;</span>
                      <span>{formatDateTime(entry.createdAt)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
