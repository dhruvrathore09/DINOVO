import { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Star } from 'lucide-react';
import { ApiError } from '../../services/api';
import {
  engagementService,
  type DashboardReviewRecord,
} from '../../services/engagementService';

export function ReviewsPage() {
  const [averageRating, setAverageRating] = useState<number | null>(null);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reviews, setReviews] = useState<DashboardReviewRecord[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'POSITIVE' | 'NEGATIVE'>('ALL');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await engagementService.getReviews();
      setAverageRating(res.averageRating);
      setTotalReviews(res.totalReviews);
      setReviews(res.reviews);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (filter === 'POSITIVE') return r.rating >= 4;
      if (filter === 'NEGATIVE') return r.rating <= 3;
      return true;
    });
  }, [reviews, filter]);

  const handleReply = async (id: string) => {
    const reply = (replyDrafts[id] || '').trim();
    if (!reply) return;
    setError('');
    setFeedback('');
    try {
      const res = await engagementService.replyToReview(id, reply);
      setFeedback(res.message);
      setReplyDrafts((prev) => ({ ...prev, [id]: '' }));
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit reply.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Reviews &amp; Feedback
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Monitor customer ratings and respond directly to feedback.
          </p>
        </div>

        <div
          className="rounded-xl bg-[#FBF8EC] px-4 py-2.5 flex items-center gap-3 self-start sm:self-auto"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <Star className="h-5 w-5 fill-[#BF897F] text-[#BF897F]" />
          <div>
            <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              {averageRating !== null ? `${averageRating} / 5.0` : 'No ratings yet'}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {totalReviews} total review(s)
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(112, 123, 109, 0.16)',
            border: '1px solid var(--dinovo-powder-blue)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            border: '1px solid rgba(191, 137, 127, 0.55)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: `All (${reviews.length})` },
          { id: 'POSITIVE', label: 'Positive (4–5 ★)' },
          { id: 'NEGATIVE', label: 'Needs Attention (1–3 ★)' },
        ].map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setFilter(btn.id as typeof filter)}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: filter === btn.id ? 'var(--dinovo-navy)' : '#FBF8EC',
              color: filter === btn.id ? '#F7F2E0' : 'var(--dinovo-slate-blue)',
              border: '1px solid var(--dinovo-border)',
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Loading reviews...
        </p>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
          style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-slate-blue)' }}
        >
          No customer reviews match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((review) => (
            <div
              key={review.id}
              className="rounded-xl bg-[#FBF8EC] p-5 space-y-3"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-sm" style={{ color: 'var(--dinovo-navy)' }}>
                    {review.reviewerName}
                    {review.customer ? ` (${review.customer.guestCode})` : ''}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(5 - review.rating)} ·{' '}
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {review.comment && (
                <p className="text-sm" style={{ color: 'var(--dinovo-navy)' }}>
                  {review.comment}
                </p>
              )}

              {review.ownerReply ? (
                <div
                  className="rounded-xl p-3 text-xs"
                  style={{ backgroundColor: 'var(--dinovo-surface)' }}
                >
                  <p className="font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    Your Reply
                  </p>
                  <p className="mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {review.ownerReply}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyDrafts[review.id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [review.id]: e.target.value }))
                    }
                    placeholder="Write a thank-you or follow-up reply..."
                    className="flex-1 rounded-xl px-3 py-2 text-xs"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                  <button
                    type="button"
                    onClick={() => void handleReply(review.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
