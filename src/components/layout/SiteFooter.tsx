import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';
const GITHUB_REPO = 'https://github.com/zroussama/Worldwave-';
const LINKEDIN_URL = 'https://linkedin.com/in/zroussama';
const PORTFOLIO_URL = 'https://ohzed.netlify.app';

type ReportCategory = 'stream' | 'station_info' | 'bug' | 'suggestion';

const CATEGORY_OPTIONS: { value: ReportCategory; label: string }[] = [
  { value: 'stream', label: 'Broken radio stream' },
  { value: 'station_info', label: 'Wrong station or country info' },
  { value: 'bug', label: 'Audio or interface error' },
  { value: 'suggestion', label: 'Feature or station suggestion' },
];

function LinkedInIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

export function SiteFooter() {
  const { pathname } = useLocation();
  const player = useAudioPlayer();
  const [reportOpen, setReportOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory>('stream');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (!reportOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReportOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reportOpen]);

  const activeStation = player.currentStation;

  const openReport = () => {
    setSubmittedId(null);
    setSubmitError(null);
    setReportOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 6) {
      setSubmitError('Please write at least 6 characters describing the issue.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch(`${API_BASE}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          message: trimmed,
          pagePath: pathname,
          stationName: activeStation?.name,
          stationUuid: activeStation?.stationuuid,
        }),
      });
      const isJson = (response.headers.get('content-type') || '').toLowerCase().includes('json');
      if (!response.ok) {
        const body = isJson
          ? ((await response.json().catch(() => ({}))) as { error?: string })
          : {};
        throw new Error(body.error ?? 'Could not submit report right now.');
      }
      if (!isJson) {
        throw new Error('Report service is not available on this host.');
      }
      const data = (await response.json()) as { reportId?: string };
      setSubmittedId(data.reportId ?? 'received');
      setMessage('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? `${err.message} You can also open an issue on GitHub below.`
          : 'Could not reach server. You can open an issue on GitHub below.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const githubIssueUrl = `${GITHUB_REPO}/issues/new?title=${encodeURIComponent(
    `[WorldWave Report] ${category.replace('_', ' ')}${activeStation ? ` — ${activeStation.name}` : ''}`,
  )}&body=${encodeURIComponent(
    `**Page:** ${pathname}\n${activeStation ? `**Station:** ${activeStation.name} (${activeStation.country})\n` : ''}\n**Details:**\n${message || 'Describe the error or broken stream here.'}`,
  )}`;

  return (
    <>
      <footer className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-[26px] px-6 py-7 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            {/* Brand summary */}
            <div className="max-w-sm space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-[#E8EDF3] bg-white shadow-xs">
                  <img
                    src="/worldwave-icon.jpg"
                    alt="WorldWave"
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="text-sm font-bold tracking-tight text-[#171B26]">
                  WorldWave
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#8490A0]">
                One planet. Thousands of voices. Explore live international radio stations on an
                interactive 3D Earth and dotted radio globe.
              </p>
            </div>

            {/* Internal SEO Navigation Links */}
            <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-10 gap-y-2 text-xs sm:grid-cols-3">
              <Link to="/" className="font-medium text-[#8490A0] transition-colors hover:text-[#171B26]">
                Discover Radio
              </Link>
              <Link to="/explore" className="font-medium text-[#8490A0] transition-colors hover:text-[#171B26]">
                3D Radio Globe
              </Link>
              <Link to="/countries" className="font-medium text-[#8490A0] transition-colors hover:text-[#171B26]">
                Countries
              </Link>
              <Link to="/genres" className="font-medium text-[#8490A0] transition-colors hover:text-[#171B26]">
                Genres
              </Link>
              <Link to="/guides" className="font-medium text-[#8490A0] transition-colors hover:text-[#171B26]">
                Guides
              </Link>
              <Link to="/countries/tunisia" className="font-medium text-[#8490A0] transition-colors hover:text-[#171B26]">
                Tunisia Radio
              </Link>
            </nav>

            {/* Report Error / Signal Bug Button */}
            <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
              <button
                type="button"
                onClick={openReport}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8EDF3] bg-white px-4 py-2 text-xs font-semibold text-[#171B26] shadow-xs transition-all hover:border-rose-300 hover:bg-rose-50/70 hover:text-rose-700"
              >
                <Flag className="h-3.5 w-3.5 text-rose-500" />
                Report Error / Signal Issue
              </button>
              <p className="text-[11px] text-[#8490A0]">
                Broken stream or bug? Let us know.
              </p>
            </div>
          </div>

          {/* Developer Credit & LinkedIn Bar */}
          <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-[#E8EDF3] pt-5 text-xs text-[#8490A0] sm:flex-row sm:items-center">
            <p>
              Designed &amp; engineered by{' '}
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#171B26] underline-offset-2 transition-colors hover:text-blue-600 hover:underline"
              >
                Oussama Zribi
              </a>
              <span className="mx-1.5 text-[#CBD5E1]">·</span>
              <span>© {new Date().getFullYear()} WorldWave</span>
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Oussama Zribi on LinkedIn"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EDF3] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#171B26] transition-all hover:border-blue-500/35 hover:bg-blue-50 hover:text-blue-700"
              >
                <LinkedInIcon className="h-3.5 w-3.5 text-[#0A66C2]" />
                LinkedIn
              </a>
              <a
                href={GITHUB_REPO}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EDF3] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#171B26] transition-all hover:border-[#171B26]/30 hover:bg-white"
              >
                GitHub
                <ExternalLink className="h-3 w-3 text-[#8490A0]" />
              </a>
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EDF3] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#171B26] transition-all hover:border-blue-500/35 hover:bg-white"
              >
                Portfolio
                <ExternalLink className="h-3 w-3 text-[#8490A0]" />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Signal Error / Report Issue Modal */}
      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report an error or stream issue"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#171B26]/30 p-4 backdrop-blur-md"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="ww-cta-enter relative w-full max-w-md rounded-[28px] border border-white/95 bg-white/95 p-6 shadow-[0_28px_80px_rgba(23,27,38,0.22)] backdrop-blur-3xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              aria-label="Close report dialog"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#8490A0] hover:bg-[#F1F5F9] hover:text-[#171B26]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <Flag className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#171B26]">Report an Issue</h2>
                <p className="text-xs text-[#8490A0]">Help keep WorldWave fast and accurate.</p>
              </div>
            </div>

            {submittedId ? (
              <div className="mt-6 space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#171B26]">Thank you for your report</p>
                  <p className="mt-1 text-xs text-[#8490A0]">
                    Reference ID: <span className="font-mono text-[#171B26]">{submittedId}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#171B26] text-xs font-semibold text-white hover:bg-blue-600"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="ww-report-category" className="block text-xs font-semibold text-[#171B26]">
                    Issue type
                  </label>
                  <select
                    id="ww-report-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ReportCategory)}
                    className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {activeStation && (
                  <p className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#8490A0]">
                    Attached context: <span className="font-semibold text-[#171B26]">{activeStation.name}</span> ({activeStation.country})
                  </p>
                )}

                <div>
                  <label htmlFor="ww-report-message" className="block text-xs font-semibold text-[#171B26]">
                    Details
                  </label>
                  <textarea
                    id="ww-report-message"
                    rows={4}
                    required
                    minLength={6}
                    maxLength={800}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe the broken stream, wrong country metadata, or error you noticed…"
                    className="glass-input mt-1.5 w-full resize-none rounded-xl px-3.5 py-2.5 text-sm placeholder:text-[#8490A0]"
                  />
                </div>

                {submitError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {submitError}
                  </p>
                )}

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-blue-600 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.28)] transition-all hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {submitting ? 'Sending…' : 'Send Report'}
                  </button>
                  <a
                    href={githubIssueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#8490A0] hover:bg-[#F8FAFC] hover:text-[#171B26]"
                  >
                    Prefer GitHub? Open an issue
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
