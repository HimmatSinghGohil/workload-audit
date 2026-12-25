import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { LAUNCH_KIT_POSTS } from '../../data/hqContent';
import { replaceLiveUrl } from '../../utils/hqMetrics';

interface LaunchKitSectionProps {
  liveUrl: string;
  onLiveUrlChange: (nextUrl: string) => void;
  onLiveUrlBlur: () => void;
  savingUrl: boolean;
}

export function LaunchKitSection({
  liveUrl,
  onLiveUrlChange,
  onLiveUrlBlur,
  savingUrl,
}: LaunchKitSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    }
  }

  return (
    <section aria-labelledby="hq-launch-kit-heading" className="space-y-6">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          02 / Launch kit
        </p>
        <h2
          id="hq-launch-kit-heading"
          className="font-heading text-[26px] font-bold leading-[1.2] text-[var(--color-text-primary)]"
        >
          Share posts &amp; DM
        </h2>
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
        <label
          htmlFor="hq-live-url"
          className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]"
        >
          Your live URL
        </label>
        <input
          id="hq-live-url"
          type="url"
          value={liveUrl}
          onChange={(e) => onLiveUrlChange(e.target.value)}
          onBlur={onLiveUrlBlur}
          maxLength={300}
          placeholder="https://your-live-page-url.com"
          className="form-input mt-2 border-[var(--color-border)]"
        />
        <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">
          {savingUrl
            ? 'Saving…'
            : 'Replaces [YOUR LINK] in every post below and saves automatically.'}
        </p>
      </div>

      <div className="space-y-4">
        {LAUNCH_KIT_POSTS.map((post) => {
          const renderedBody = replaceLiveUrl(post.body, liveUrl);
          const isCopied = copiedId === post.id;

          return (
            <article
              key={post.id}
              className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                {post.caption}
              </p>

              <div className="mt-4 max-w-[75ch] whitespace-pre-line text-[16px] leading-[1.6] text-[var(--color-text-primary)]">
                {renderedBody}
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => void handleCopy(post.id, renderedBody)}
                  className="btn-primary px-5 py-2.5"
                >
                  {isCopied ? (
                    <>
                      <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={16} strokeWidth={1.75} aria-hidden="true" />
                      Copy post
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
