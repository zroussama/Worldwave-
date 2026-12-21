import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight } from 'lucide-react';
import { GUIDE_ARTICLES, getGuideBySlug } from '../data/seoCatalog.ts';

export function GuidesPage() {
  const { slug } = useParams();
  const article = slug ? getGuideBySlug(slug) : null;

  if (!slug) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#8490A0]">
          <Link to="/" className="hover:text-[#171B26]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#171B26]">Guides</span>
        </nav>

        <header className="max-w-3xl space-y-2 border-b border-[#E8EDF3] pb-5 sm:pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-4xl">
            Global Radio Guides
          </h1>
          <p className="text-sm leading-relaxed text-[#8490A0]">
            Original practical guides on discovering live international broadcasts, exploring radio
            culture across countries, and understanding how WorldWave’s interactive dotted globe works.
          </p>
        </header>

        <div className="grid gap-5 md:grid-cols-2">
          {GUIDE_ARTICLES.map((item) => (
            <Link
              key={item.slug}
              to={`/guides/${item.slug}`}
              className="glass-card group flex flex-col justify-between rounded-[24px] p-6"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#8490A0]">
                  <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                  <span className="font-semibold text-blue-600">{item.category}</span>
                  <span>·</span>
                  <span>{item.readingTime}</span>
                </div>
                <h2 className="mt-3 text-xl font-semibold tracking-tight text-[#171B26]">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">{item.summary}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                Read guide
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-12">
          <h1 className="text-2xl font-bold text-[#171B26]">Guide not found</h1>
          <Link
            to="/guides"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            All guides
          </Link>
        </div>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#8490A0]">
        <Link to="/" className="hover:text-[#171B26]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/guides" className="hover:text-[#171B26]">Guides</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-[#171B26]">{article.title}</span>
      </nav>

      <header className="space-y-3 border-b border-[#E8EDF3] pb-5 sm:pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          {article.category} · {article.readingTime}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-4xl">
          {article.title}
        </h1>
        <p className="text-base leading-relaxed text-[#4B5563]">{article.summary}</p>
      </header>

      <div className="space-y-8">
        {article.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#171B26]">
              {section.heading}
            </h2>
            {section.paragraphs.map((p, idx) => (
              <p key={idx} className="text-[15px] leading-relaxed text-[#374151]">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      <aside className="glass-panel rounded-3xl p-6">
        <h2 className="text-sm font-semibold text-[#171B26]">Continue Exploring</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {article.relatedLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EDF3] bg-white px-4 py-2 text-xs font-semibold text-[#171B26] transition-colors hover:border-blue-500/35 hover:text-blue-600"
            >
              {link.label}
              <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </div>
      </aside>
    </article>
  );
}
