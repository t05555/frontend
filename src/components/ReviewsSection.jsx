import React, { useEffect, useState } from 'react';
import { Send, Star, UserRound } from 'lucide-react';
import { apiUrl } from '../api.js';

const initialForm = { name: '', rating: '5', avatar: 'neutral', text: '' };
const avatarLabels = { male: 'Male profile', female: 'Female profile', neutral: 'Neutral profile' };

function ReviewStars({ rating }) {
  const stars = Math.max(0, Math.min(5, Number(rating) || 0));
  return <div className="review-stars" role="img" aria-label={`${stars} out of 5 stars`}>
    {Array.from({ length: 5 }, (_, index) => <Star key={index} className={index < stars ? 'is-filled' : 'is-empty'} aria-hidden="true" />)}
  </div>;
}

export default function ReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submissionError, setSubmissionError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/public/reviews'))
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load reviews right now.');
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error('Review data is unavailable.');
        return data;
      })
      .then((data) => { if (active) setReviews(data); })
      .catch((error) => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setSubmitted(false);
  }

  async function submitReview(event) {
    event.preventDefault();
    setSending(true);
    setSubmissionError('');
    setSubmitted(false);
    try {
      const response = await fetch(apiUrl('/api/reviews'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, rating: Number(form.rating) }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to submit your review.');
      setForm(initialForm);
      setSubmitted(true);
    } catch (error) {
      setSubmissionError(error.message);
    } finally {
      setSending(false);
    }
  }

  return <section className="reviews-section" aria-labelledby="customer-reviews-heading">
    <div className="reviews-container">
      <div className="reviews-heading">
        <span>COMMUNITY FEEDBACK</span>
        <h2 id="customer-reviews-heading">BOWLER REVIEWS</h2>
        <p>What bowlers say about their experience with BowlersX.</p>
      </div>
      {loading && <p className="reviews-message">Loading reviews...</p>}
      {!loading && loadError && <p className="reviews-message reviews-error" role="alert">{loadError}</p>}
      {!loading && !loadError && reviews.length === 0 && <p className="reviews-message">No published reviews yet. Be the first to share your experience.</p>}
      {!loading && !loadError && reviews.length > 0 && <div className="review-grid">
        {reviews.map((review) => {
          const avatar = avatarLabels[review.avatar] ? review.avatar : 'neutral';
          return <article className="review-card" key={review._id}>
            <div className="review-card-header">
              <span className={`review-avatar review-avatar-${avatar}`} role="img" aria-label={avatarLabels[avatar]}><UserRound aria-hidden="true" /></span>
              <strong>{review.name}</strong>
            </div>
            <ReviewStars rating={review.rating} />
            <p>{review.text}</p>
          </article>;
        })}
      </div>}
      <form className="review-submit-form" onSubmit={submitReview}>
        <div className="review-submit-heading">
          <h3>Write a review</h3>
          <p>Reviews are published after approval by our team.</p>
        </div>
        {submissionError && <p className="reviews-error" role="alert">{submissionError}</p>}
        <div className="review-submit-fields">
          <label>Your name<input required maxLength={80} value={form.name} onChange={(event) => update('name', event.target.value)} /></label>
          <label>Profile avatar<select value={form.avatar} onChange={(event) => update('avatar', event.target.value)}><option value="neutral">Neutral</option><option value="female">Female</option><option value="male">Male</option></select></label>
          <label>Rating<select required value={form.rating} onChange={(event) => update('rating', event.target.value)}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}</select></label>
        </div>
        <label>Your review<textarea required minLength={3} maxLength={1000} rows={4} value={form.text} onChange={(event) => update('text', event.target.value)} /></label>
        <button type="submit" disabled={sending}><Send aria-hidden="true" />{sending ? 'SUBMITTING...' : 'SUBMIT REVIEW'}</button>
        {submitted && <p className="review-submitted" role="status">Thanks! Your review was sent for approval.</p>}
      </form>
    </div>
  </section>;
}
