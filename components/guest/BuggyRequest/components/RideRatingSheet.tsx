// Post-ride rating bottom sheet — shown once after a ride completes.
import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { rateServiceRequest } from '../../../../services/dataService';

interface RideRatingSheetProps {
  rideId: string;
  onDone: () => void;
}

const RATE_TAGS = [
  'buggy_rate_tag_good',
  'buggy_rate_tag_clean',
  'buggy_rate_tag_fast',
  'buggy_rate_tag_friendly',
  'buggy_rate_tag_smooth',
] as const;

export const RideRatingSheet: React.FC<RideRatingSheetProps> = ({ rideId, onDone }) => {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const toggleTag = (tag: string) =>
    setTags(prev => { const n = new Set(prev); n.has(tag) ? n.delete(tag) : n.add(tag); return n; });

  const handleSubmit = async () => {
    if (!rating || submitting) return;
    setSubmitting(true);
    const tagList = Array.from(tags).map(k => t(k as typeof RATE_TAGS[number])).join(', ');
    const feedback = [tagList, comment].filter(Boolean).join(' — ');
    try {
      await rateServiceRequest(rideId, rating, feedback, 'BUGGY');
    } catch { /* silent */ }
    setDone(true);
    setTimeout(onDone, 1400);
  };

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex items-end" style={{ background: 'rgba(9,23,40,0.55)', backdropFilter: 'blur(2px)' }}>
      {/* Sheet */}
      <div
        className="w-full shadow-2xl px-5 pt-5 space-y-4"
        style={{
          background: '#fffcf5',
          borderRadius: '24px 24px 0 0',
          paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))',
          borderTop: '1px solid rgba(196,138,58,0.25)',
        }}
      >
        {/* Drag handle */}
        <div className="flex justify-center -mt-1.5 mb-0.5">
          <div className="w-10 h-1 rounded-full" style={{ background: 'rgba(196,138,58,0.3)' }} />
        </div>

        {done ? (
          <div className="py-10 flex flex-col items-center gap-3">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(196,138,58,0.12)', border: '2px solid rgba(196,138,58,0.3)' }}
            >
              <span className="text-3xl">🌟</span>
            </div>
            <p className="text-base font-bold" style={{ color: '#1c1409' }}>{t('buggy_rate_success')}</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h3
                  className="text-lg font-black"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#1c1409', letterSpacing: '0.005em' }}
                >
                  {t('buggy_rate_title')}
                </h3>
                <p className="text-sm mt-0.5" style={{ color: '#9e8c78' }}>{t('buggy_rate_subtitle')}</p>
              </div>
              <button
                onClick={onDone}
                className="p-1.5 rounded-xl -mr-1 -mt-1 touch-manipulation"
                style={{ color: '#a89a85', background: 'rgba(196,138,58,0.08)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Stars */}
            <div className="flex justify-center gap-2.5 py-1">
              {[1, 2, 3, 4, 5].map(s => {
                const active = (hovered || rating) >= s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    onMouseEnter={() => setHovered(s)}
                    onMouseLeave={() => setHovered(0)}
                    className="touch-manipulation transition-transform active:scale-90"
                    style={{ transform: active && !hovered && rating === s ? 'scale(1.1)' : 'scale(1)' }}
                  >
                    <Star
                      size={42}
                      strokeWidth={1.5}
                      className="transition-all duration-150"
                      fill={active ? '#c48a3a' : 'none'}
                      stroke={active ? '#c48a3a' : 'rgba(196,138,58,0.35)'}
                      style={{ filter: active ? 'drop-shadow(0 2px 6px rgba(196,138,58,0.4))' : 'none' }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Quick tags */}
            {rating > 0 && (
              <div className="flex flex-wrap gap-2 justify-center">
                {RATE_TAGS.map(k => {
                  const text = t(k);
                  const active = tags.has(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleTag(k)}
                      className="px-3.5 py-1.5 rounded-full text-sm font-semibold transition-all touch-manipulation active:scale-95"
                      style={{
                        border: active ? 'none' : '1px solid rgba(196,138,58,0.35)',
                        background: active ? 'linear-gradient(135deg, #c48a3a, #a3712a)' : 'rgba(196,138,58,0.06)',
                        color: active ? '#fff' : '#7a6a54',
                        boxShadow: active ? '0 2px 10px rgba(196,138,58,0.32)' : 'none',
                      }}
                    >
                      {text}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Comment */}
            {rating > 0 && (
              <input
                type="text"
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder={t('buggy_rate_placeholder')}
                maxLength={150}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-2xl font-medium focus:outline-none"
                style={{ background: '#faf5ec', border: '1.5px solid rgba(196,138,58,0.22)', color: '#1c1409' }}
              />
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-0.5">
              <button
                onClick={onDone}
                className="flex-1 py-3 rounded-2xl text-sm font-semibold touch-manipulation min-h-[48px] transition-all"
                style={{ border: '1.5px solid rgba(196,138,58,0.28)', color: '#9e8c78', background: 'transparent' }}
              >
                {t('buggy_rate_skip')}
              </button>
              <button
                onClick={handleSubmit}
                disabled={!rating || submitting}
                className="flex-[2] py-3 rounded-2xl text-sm font-bold touch-manipulation min-h-[48px] transition-all active:scale-[0.98]"
                style={{
                  background: rating && !submitting
                    ? 'linear-gradient(135deg, #c48a3a 0%, #a3712a 100%)'
                    : '#e8ddd0',
                  color: rating && !submitting ? '#fff' : '#b0a090',
                  boxShadow: rating && !submitting ? '0 4px 16px rgba(196,138,58,0.42)' : 'none',
                }}
              >
                {submitting ? t('buggy_rate_submitting') : t('buggy_rate_submit')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
