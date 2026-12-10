import React, { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import { type TributeEntry } from '../types/memorial';
import { postTribute } from '../services/memorialService';
import { formatReadableDate } from '../utils/formatters';

interface CondolenceWallProps {
  memorialId: string;
  fullName: string;
  tributes?: Record<string, TributeEntry>;
  requireApproval: boolean;
}

export const CondolenceWall: React.FC<CondolenceWallProps> = ({
  memorialId,
  fullName,
  tributes,
  requireApproval,
}) => {
  const [authorName, setAuthorName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const approvedTributes = Object.values(tributes || {})
    .filter((t) => t.status === 'approved')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !message.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await postTribute(
        memorialId,
        {
          authorName,
          relationship,
          location,
          message,
        },
        requireApproval
      );
      setAuthorName('');
      setRelationship('');
      setLocation('');
      setMessage('');
      setSubmittedNotice(
        requireApproval
          ? 'Thank you. Your condolence message has been submitted for family review.'
          : 'Thank you. Your tribute has been added to the memorial wall.'
      );
      setTimeout(() => setSubmittedNotice(null), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="pt-8 border-t border-[#E5DEC9]">
      <div className="mb-6">
        <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-medium">
          Condolence Register & Shared Memories
        </div>
        <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mt-1">
          Tributes & Condolence Wall ({approvedTributes.length})
        </h2>
      </div>

      {/* Write a Tribute Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#F6F2EA] border border-[#E5DEC9] rounded-xl p-5 sm:p-6 mb-8"
      >
        <h3 className="text-base font-semibold text-[#1C1917] font-serif-editorial mb-3">
          Leave a Condolence Message or Cherished Memory for {fullName}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              Your Full Name *
            </label>
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g., Dr. Elizabeth Varghese"
              className="w-full px-3 py-2 text-xs bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              Relation / Association (Optional)
            </label>
            <input
              type="text"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              placeholder="e.g., Family Friend, Colleague"
              className="w-full px-3 py-2 text-xs bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              City / Place (Optional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Kottayam / Dubai"
              className="w-full px-3 py-2 text-xs bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
            />
          </div>
        </div>

        <div className="mb-3">
          <label className="block text-xs font-medium text-[#57534E] mb-1">
            Your Message of Sympathy *
          </label>
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share a comforting prayer, words of sympathy, or a special memory..."
            className="w-full px-3 py-2 text-xs bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {isSubmitting ? 'Posting Tribute...' : 'Post Tribute'}
          </button>

          {submittedNotice && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              {submittedNotice}
            </div>
          )}
        </div>
      </form>

      {/* Tributes List */}
      {approvedTributes.length === 0 ? (
        <div className="text-center py-10 px-4 border border-dashed border-[#D6CEBE] rounded-xl bg-white/50">
          <p className="text-base font-serif-editorial italic text-[#57534E]">
            No condolence messages have been posted yet. Be the first to share a prayer or cherished memory.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {approvedTributes.map((trib) => (
            <article
              key={trib.id}
              className="bg-white border border-[#E5DEC9] rounded-xl p-5"
            >
              <p className="text-sm sm:text-base text-[#1C1917] leading-relaxed whitespace-pre-line font-serif-editorial">
                “{trib.message}”
              </p>
              <div className="mt-3 pt-3 border-t border-[#F2ECE1] flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                <span className="font-semibold text-[#1C1917]">
                  {trib.authorName}
                </span>
                {trib.relationship && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{trib.relationship}</span>
                  </>
                )}
                {trib.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{trib.location}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {formatReadableDate(new Date(trib.createdAt).toISOString())}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
