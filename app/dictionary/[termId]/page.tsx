import Link from "next/link";
import type { Metadata } from "next";
import MorphologyBreakdown from "@/components/dictionary/MorphologyBreakdown";
import { getTermById, getTermsBySystem } from "@/lib/supabase/queries/dictionary";

interface TermDetailPageProps {
  params: Promise<{
    termId: string;
  }>;
}

export async function generateMetadata({ params }: TermDetailPageProps): Promise<Metadata> {
  const { termId } = await params;
  const term = await getTermById(termId);

  if (!term) {
    return {
      title: "Term not found | Dictionary",
      description: "The requested medical term could not be found.",
    };
  }

  return {
    title: `${term.word} | Medical Dictionary`,
    description: term.def_en,
  };
}

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Array<{ termId: string }>> {
  return [];
}

export default async function TermDetailPage({ params }: TermDetailPageProps) {
  const { termId } = await params;
  const term = await getTermById(termId);

  if (!term) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
        <Link
          href="/dictionary"
          className="inline-flex items-center text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          ← Back to Dictionary
        </Link>
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8">
          <h1 className="text-xl font-semibold text-slate-900">Term not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The requested term does not exist or may have been removed.
          </p>
        </div>
      </main>
    );
  }

  const relatedPool = await getTermsBySystem(term.body_system_id);
  const relatedTerms = relatedPool.filter((item) => item.id !== term.id).slice(0, 3);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <Link href="/dictionary" className="inline-flex items-center text-sm font-medium text-teal-700 hover:text-teal-800">
        ← Back to Dictionary
      </Link>

      <article className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <header className="mb-4">
          <h1 className="text-3xl font-bold text-slate-900">{term.word}</h1>
          {term.phonetic ? <p className="mt-1 text-slate-600">/{term.phonetic}/</p> : null}
          <p className="mt-2 text-sm text-slate-600">
            Body System: <span className="font-semibold text-slate-800">{term.body_system?.name_en ?? "Unknown"}</span>
          </p>
        </header>

        <MorphologyBreakdown word={term.word} prefix={term.prefix} root={term.root} suffix={term.suffix} />

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <DefinitionCard title="English Definition" value={term.def_en} />
          <DefinitionCard title="French Definition" value={term.def_fr} />
          <DefinitionCard title="Arabic Definition" value={term.def_ar} />
        </section>

        {term.example_en ? (
          <section className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Example Sentence</h2>
            <p className="mt-2 text-slate-800">{term.example_en}</p>
          </section>
        ) : null}
      </article>

      <section className="mt-6">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">Related Terms</h2>
        {relatedTerms.length === 0 ? (
          <p className="text-sm text-slate-600">No related terms available in this body system yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTerms.map((related) => (
              <li key={related.id}>
                <Link
                  href={`/dictionary/${related.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 text-slate-800 hover:border-teal-300 hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <p className="font-semibold">{related.word}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{related.def_en}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

interface DefinitionCardProps {
  title: string;
  value: string;
}

function DefinitionCard({ title, value }: DefinitionCardProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{title}</h2>
      <p className="mt-2 text-slate-800">{value}</p>
    </section>
  );
}
