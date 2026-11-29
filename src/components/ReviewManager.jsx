import React, { useEffect, useState } from 'react';
import { Check, Edit3, Star, Trash2, X } from 'lucide-react';
import { apiUrl } from '../api.js';

const emptyReview = { name: '', rating: '5', avatar: 'neutral', text: '', status: 'approved' };

async function request(path, options, token) {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}), Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Request failed');
  return response.status === 204 ? null : response.json();
}

export default function ReviewManager({ token }) {
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState(emptyReview);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadReviews() {
    setLoading(true);
    setError('');
    try {
      const data = await request('/api/admin/reviews', {}, token);
      if (!Array.isArray(data)) throw new Error('Review data is unavailable.');
      setReviews(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadReviews(); }, [token]);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setNotice('');
  }

  function editReview(review) {
    setEditingId(review._id);
    setForm({
      name: review.name,
      rating: String(review.rating),
      avatar: review.avatar || 'neutral',
      text: review.text,
      status: review.status,
    });
    setNotice('');
  }

  function cancelEdit() {
    setEditingId('');
    setForm(emptyReview);
    setNotice('');
  }

  async function saveReview(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = { ...form, rating: Number(form.rating) };
      await request(editingId ? `/api/admin/reviews/${editingId}` : '/api/admin/reviews', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      }, token);
      setEditingId('');
      setForm(emptyReview);
      setNotice('Review saved.');
      await loadReviews();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(review, status) {
    setError('');
    setNotice('');
    try {
      const updated = await request(`/api/admin/reviews/${review._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }, token);
      setReviews((current) => current.map((item) => item._id === updated._id ? updated : item));
      setNotice(status === 'approved' ? 'Review approved and published.' : 'Review rejected.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteReview(review) {
    if (!window.confirm(`Permanently delete the review from ${review.name}?`)) return;
    setError('');
    setNotice('');
    try {
      await request(`/api/admin/reviews/${review._id}`, { method: 'DELETE' }, token);
      setReviews((current) => current.filter((item) => item._id !== review._id));
      if (editingId === review._id) {
        setEditingId('');
        setForm(emptyReview);
      }
      setNotice('Review deleted.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return <div className="review-admin-page">
    <p className="review-admin-intro">Customer submissions stay hidden from the storefront until approved. Reviews created by an admin are approved by default.</p>
    <form className="review-admin-form" onSubmit={saveReview}>
      <h2>{editingId ? 'Edit review' : 'Write a review'}</h2>
      <div className="review-admin-fields">
        <label>Display name<input required maxLength={80} value={form.name} onChange={(event) => update('name', event.target.value)} /></label>
        <label>Rating<select required value={form.rating} onChange={(event) => update('rating', event.target.value)}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}</select></label>
        <label>Profile avatar<select value={form.avatar} onChange={(event) => update('avatar', event.target.value)}><option value="neutral">Neutral</option><option value="female">Female</option><option value="male">Male</option></select></label>
        <label>Publish status<select value={form.status} onChange={(event) => update('status', event.target.value)}><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option></select></label>
      </div>
      <label>Review text<textarea required minLength={3} maxLength={1000} rows={4} value={form.text} onChange={(event) => update('text', event.target.value)} /></label>
      {error && <p className="review-admin-error" role="alert">{error}</p>}
      {notice && <p className="review-admin-notice" role="status">{notice}</p>}
      <div className="review-admin-form-actions">
        <button type="submit" className="primary-button" disabled={saving}>{saving ? 'SAVING...' : editingId ? 'SAVE REVIEW' : 'PUBLISH REVIEW'}</button>
        {editingId && <button type="button" className="review-admin-cancel" onClick={cancelEdit}>CANCEL</button>}
      </div>
    </form>
    <section className="review-admin-list" aria-labelledby="review-admin-list-heading">
      <h2 id="review-admin-list-heading">All reviews <span>{reviews.length}</span></h2>
      {loading && <p>Loading reviews...</p>}
      {!loading && !error && reviews.length === 0 && <p>No reviews have been submitted yet.</p>}
      {!loading && reviews.map((review) => <article className="review-admin-card" key={review._id}>
        <div className="review-admin-card-head">
          <div><strong>{review.name}</strong><span>{review.source === 'admin' ? 'Admin review' : 'Customer submission'}</span></div>
          <span className={`review-admin-status status-${review.status}`}>{review.status}</span>
        </div>
        <div className="review-admin-rating" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} className={index < Number(review.rating) ? 'is-filled' : ''} />)}</div>
        <p>{review.text}</p>
        <div className="review-admin-card-actions">
          <button type="button" onClick={() => editReview(review)}><Edit3 /> EDIT</button>
          {review.status !== 'approved' && <button type="button" className="approve-review-button" onClick={() => setStatus(review, 'approved')}><Check /> APPROVE &amp; PUBLISH</button>}
          {review.status !== 'rejected' && <button type="button" className="reject-review-button" onClick={() => setStatus(review, 'rejected')}><X /> REJECT</button>}
          <button type="button" className="delete-review-button" onClick={() => deleteReview(review)}><Trash2 /> DELETE</button>
        </div>
      </article>)}
    </section>
  </div>;
}
