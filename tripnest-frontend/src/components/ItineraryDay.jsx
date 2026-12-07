import React, { useEffect, useState } from 'react';
import { addActivity, updateActivity, deleteActivity, reorderActivities } from '../services/trip.service';
import { generateItineraryDay } from '../services/travelGuide.service';

const ACTIVITY_TYPES = ['SIGHTSEEING', 'TRANSPORT', 'ACCOMMODATION', 'DINING', 'ADVENTURE', 'SHOPPING'];

const ACTIVITY_ICONS = {
  SIGHTSEEING: '🏛️',
  TRANSPORT: '🚗',
  ACCOMMODATION: '🏨',
  DINING: '🍽️',
  ADVENTURE: '🧗',
  SHOPPING: '🛍️',
};

/**
 * ItineraryDay — shows a single itinerary day with its activities.
 * Handles activity CRUD inline.
 */
const ItineraryDay = ({ day, tripId, onDelete, onUpdate }) => {
  const [activities, setActivities] = useState(day.activities || []);
  const [showForm, setShowForm] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [actForm, setActForm] = useState(emptyActivityForm());
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setActivities(day.activities || []);
  }, [day.activities]);

  const publishActivities = (nextActivities) => {
    setActivities(nextActivities);
    onUpdate?.({ ...day, activities: nextActivities });
  };

  function emptyActivityForm() {
    return {
      name: '', description: '', activityType: 'SIGHTSEEING', startTime: '', endTime: '',
      location: '', cost: '', latitude: '', longitude: '', visitDurationMinutes: '',
    };
  }

  const openAddForm = () => {
    setEditingActivity(null);
    setActForm(emptyActivityForm());
    setShowForm(true);
    setError('');
  };

  const openEditForm = (act) => {
    setEditingActivity(act);
    setActForm({
      name: act.name || '',
      description: act.description || '',
      activityType: act.activityType || 'SIGHTSEEING',
      startTime: act.startTime || '',
      endTime: act.endTime || '',
      location: act.location || '',
      cost: act.cost != null ? String(act.cost) : '',
      latitude: act.latitude != null ? String(act.latitude) : '',
      longitude: act.longitude != null ? String(act.longitude) : '',
      visitDurationMinutes: act.visitDurationMinutes != null ? String(act.visitDurationMinutes) : '',
    });
    setShowForm(true);
    setError('');
  };

  const handleActChange = (e) => {
    const { name, value } = e.target;
    setActForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleActSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      ...actForm,
      cost: actForm.cost ? parseFloat(actForm.cost) : null,
      latitude: actForm.latitude ? parseFloat(actForm.latitude) : null,
      longitude: actForm.longitude ? parseFloat(actForm.longitude) : null,
      visitDurationMinutes: actForm.visitDurationMinutes ? parseInt(actForm.visitDurationMinutes, 10) : null,
    };
    if (!payload.startTime) payload.startTime = null;
    if (!payload.endTime) payload.endTime = null;

    try {
      if (editingActivity) {
        const updated = await updateActivity(day.id, editingActivity.id, payload);
        publishActivities(activities.map((activity) => (
          activity.id === updated.id ? updated : activity
        )));
      } else {
        const created = await addActivity(day.id, payload);
        publishActivities([...activities, created]);
      }
      setShowForm(false);
      setActForm(emptyActivityForm());
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save activity.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteActivity = async (actId) => {
    if (!window.confirm('Delete this activity?')) return;
    setError('');
    try {
      await deleteActivity(day.id, actId);
      publishActivities(activities.filter((activity) => activity.id !== actId));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to delete activity.');
    }
  };

  const handleGenerateItinerary = async () => {
    setError('');
    setGenerating(true);
    try {
      const generatedDay = await generateItineraryDay(tripId, day.id, {});
      if (!Array.isArray(generatedDay?.activities) || generatedDay.activities.length === 0) {
        throw new Error('The local AI provider returned an invalid itinerary response.');
      }
      setActivities(generatedDay.activities);
      onUpdate?.(generatedDay);
    } catch (requestError) {
      setError(requestError.response?.data?.message
        || requestError.message
        || 'Could not generate an itinerary for this day.');
    } finally {
      setGenerating(false);
    }
  };

  const moveActivity = async (index, offset) => {
    const reordered = [...activities];
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= reordered.length) return;
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setError('');
    setReordering(true);
    try {
      const saved = await reorderActivities(day.id, reordered.map((activity) => activity.id));
      if (!Array.isArray(saved) || saved.length !== reordered.length) {
        throw new Error('The saved activity order could not be confirmed.');
      }
      publishActivities(saved);
    } catch (requestError) {
      setError(requestError.response?.data?.message
        || requestError.message
        || 'Could not reorder activities.');
    } finally {
      setReordering(false);
    }
  };

  return (
    <div className="day-card">
      <div className="day-card-header">
        <div>
          <h3 className="day-title">Day {day.dayNumber}</h3>
          {day.date && <span className="day-date">{day.date}</span>}
        </div>
        <div className="day-actions">
          {activities.length === 0 && !showForm && (
            <button
              type="button"
              className="btn btn-sm btn-outline btn-auto"
              onClick={handleGenerateItinerary}
              disabled={generating}
              aria-label={`Generate itinerary for Day ${day.dayNumber} with AI`}
            >
              {generating ? 'Generating…' : '✨ Generate with AI'}
            </button>
          )}
          <button className="btn btn-sm btn-outline btn-auto" onClick={openAddForm} id={`add-activity-day-${day.id}`}>
            + Activity
          </button>
          <button className="btn btn-sm btn-danger btn-auto" onClick={() => onDelete(day.id)} id={`delete-day-${day.id}`}>
            Delete Day
          </button>
        </div>
      </div>

      {day.notes && <p className="day-notes">{day.notes}</p>}

      {error && <div className="alert alert-error" role="alert" style={{ marginBottom: '0.75rem' }}>{error}</div>}

      {/* Activities */}
      <div className="activity-list">
        {activities.length === 0 && !showForm && (
          <p className="text-muted" style={{ fontSize: '0.875rem' }}>No activities yet. Add one above.</p>
        )}
        {activities.map((act, index) => (
          <div key={act.id} className="activity-item">
            <div className="activity-icon">{ACTIVITY_ICONS[act.activityType] || '📌'}</div>
            <div className="activity-info">
              <div className="activity-name">{act.name || act.activityName}</div>
              <div className="activity-meta">
                <span className="badge badge-activity">{act.activityType}</span>
                {act.startTime && <span>{act.startTime}{act.endTime ? ` – ${act.endTime}` : ''}</span>}
                {act.location && <span>📍 {act.location}</span>}
                {act.visitDurationMinutes != null && (
                  <span>{act.visitDurationMinutes} min visit</span>
                )}
                {act.cost != null && <span>₹{Number(act.cost).toLocaleString('en-IN')}</span>}
                {act.latitude != null && act.longitude != null && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${act.latitude}&mlon=${act.longitude}#map=16/${act.latitude}/${act.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open map for ${act.name || act.activityName}`}
                  >
                    Map location
                  </a>
                )}
              </div>
              {act.description && <p className="activity-desc">{act.description}</p>}
            </div>
            <div className="activity-actions">
              <button
                type="button"
                className="btn btn-sm btn-outline btn-auto"
                onClick={() => moveActivity(index, -1)}
                disabled={reordering || index === 0}
                aria-label={`Move ${act.name} earlier`}
              >↑</button>
              <button
                type="button"
                className="btn btn-sm btn-outline btn-auto"
                onClick={() => moveActivity(index, 1)}
                disabled={reordering || index === activities.length - 1}
                aria-label={`Move ${act.name} later`}
              >↓</button>
              <button className="btn btn-sm btn-outline btn-auto" onClick={() => openEditForm(act)} id={`edit-act-${act.id}`}>Edit</button>
              <button className="btn btn-sm btn-danger btn-auto" onClick={() => handleDeleteActivity(act.id)} id={`delete-act-${act.id}`}>✕</button>
            </div>
          </div>
        ))}
      </div>

      {/* Activity Form */}
      {showForm && (
        <div className="activity-form-box">
          <h4 style={{ marginBottom: '0.75rem' }}>{editingActivity ? 'Edit Activity' : 'Add Activity'}</h4>
          <form onSubmit={handleActSubmit} id={`activity-form-${day.id}`}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor={`act-name-${day.id}`}>Activity Name *</label>
                <input
                  id={`act-name-${day.id}`}
                  name="name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Visit Eiffel Tower"
                  value={actForm.name}
                  onChange={handleActChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor={`act-type-${day.id}`}>Type</label>
                <select
                  id={`act-type-${day.id}`}
                  name="activityType"
                  className="form-input form-select"
                  value={actForm.activityType}
                  onChange={handleActChange}
                >
                  {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor={`act-latitude-${day.id}`}>Latitude</label>
                <input id={`act-latitude-${day.id}`} name="latitude" type="number" min="-90" max="90" step="any" className="form-input" value={actForm.latitude} onChange={handleActChange} />
              </div>
              <div className="form-group">
                <label htmlFor={`act-longitude-${day.id}`}>Longitude</label>
                <input id={`act-longitude-${day.id}`} name="longitude" type="number" min="-180" max="180" step="any" className="form-input" value={actForm.longitude} onChange={handleActChange} />
              </div>
              <div className="form-group">
                <label htmlFor={`act-duration-${day.id}`}>Visit duration (minutes)</label>
                <input id={`act-duration-${day.id}`} name="visitDurationMinutes" type="number" min="1" max="1440" className="form-input" value={actForm.visitDurationMinutes} onChange={handleActChange} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor={`act-start-${day.id}`}>Start Time</label>
                <input id={`act-start-${day.id}`} name="startTime" type="time" className="form-input" value={actForm.startTime} onChange={handleActChange} />
              </div>
              <div className="form-group">
                <label htmlFor={`act-end-${day.id}`}>End Time</label>
                <input id={`act-end-${day.id}`} name="endTime" type="time" className="form-input" value={actForm.endTime} onChange={handleActChange} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor={`act-location-${day.id}`}>Location</label>
                <input id={`act-location-${day.id}`} name="location" type="text" className="form-input" placeholder="Address or landmark" value={actForm.location} onChange={handleActChange} />
              </div>
              <div className="form-group">
                <label htmlFor={`act-cost-${day.id}`}>Cost (₹)</label>
                <input id={`act-cost-${day.id}`} name="cost" type="number" min="0" step="0.01" className="form-input" placeholder="Optional" value={actForm.cost} onChange={handleActChange} />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor={`act-desc-${day.id}`}>Description</label>
              <textarea id={`act-desc-${day.id}`} name="description" className="form-input form-textarea" rows={2} placeholder="Optional notes" value={actForm.description} onChange={handleActChange} />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary btn-auto" disabled={saving} id={`save-act-${day.id}`}>
                {saving ? <span className="spinner" /> : 'Save Activity'}
              </button>
              <button type="button" className="btn btn-outline btn-auto" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ItineraryDay;
