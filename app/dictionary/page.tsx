import Link from "next/link";
import { getBodySystems, searchTerms } from "@/lib/supabase/queries/dictionary";
import DictionaryPageClient from "@/components/dictionary/DictionaryPageClient";

export const dynamic = "force-dynamic";

export default async function DictionaryPage() {
  const [systems, initialTerms] = await Promise.all([getBodySystems(), searchTerms("")]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-600">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/" className="hover:text-teal-700">
              Home
            </Link>
          </li>
          <li aria-hidden="true">{" > "}</li>
          <li className="font-medium text-slate-900">Dictionary</li>
        </ol>
      </nav>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Medical Dictionary</h1>
        <p className="mt-1 text-sm text-slate-600">
          Explore terms classified by human body systems with morphology and multilingual definitions.
        </p>
      </header>

      <DictionaryPageClient systems={systems} initialTerms={initialTerms} />
    </main>
  );
}
