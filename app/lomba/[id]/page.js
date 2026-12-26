import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/lib/formatDate";

// Metadata dinamis untuk SEO — judul tab browser & Google
export async function generateMetadata({ params }) {
  const { id } = await params;
  const { data } = await supabase
    .from("events")
    .select("title, description")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (!data) {
    return { title: "Lomba tidak ditemukan | Direktori Info Lomba" };
  }

  return {
    title: `${data.title} | Direktori Info Lomba`,
    description: data.description ?? undefined,
  };
}

export default async function LombaDetailPage({ params }) {
  const { id } = await params;

  // Validasi id harus angka — kalau bukan, langsung 404
  if (!/^\d+$/.test(id)) {
    notFound();
  }

  const { data: event, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .eq("status", "published") // RLS juga menjaga, ini eksplisit di query
    .maybeSingle();

  if (error || !event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <nav className="mb-6 text-sm">
          <Link href="/" className="text-blue-600 hover:underline">
            &larr; Kembali ke daftar lomba
          </Link>
        </nav>

        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="mb-6 border-b border-slate-200 pb-4">
            <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
              {event.category}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              {event.title}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Deadline:{" "}
              <time dateTime={event.deadline} className="font-medium text-slate-700">
                {formatDate(event.deadline)}
              </time>
            </p>
          </header>

          {event.image && (
            <img
              src={event.image}
              alt={`Poster ${event.title}`}
              className="mb-6 block h-auto w-full rounded-lg"
            />
          )}

          <section className="prose prose-slate max-w-none">
            <h2 className="mb-2 text-lg font-semibold text-slate-900">
              Deskripsi
            </h2>
            <p className="whitespace-pre-line leading-relaxed text-slate-700">
              {event.description || "Belum ada deskripsi untuk lomba ini."}
            </p>
          </section>

          <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-400">
            Ditambahkan pada{" "}
            <time dateTime={event.created_at}>
              {formatDate(event.created_at)}
            </time>
          </footer>
        </article>

        <footer className="mt-10 border-t border-slate-200 pt-4 text-sm text-slate-500">
          <p>&copy; 2026 Muhamad Rafli</p>
        </footer>
      </div>
    </div>
  );
}