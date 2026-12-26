"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const CATEGORIES = ["all", "SD", "SMP", "SMA", "Mahasiswa"];

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function fetchEvents() {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .order("deadline", { ascending: true });

      if (error) {
        console.error("Gagal mengambil data:", error.message);
        setEvents([]);
      } else {
        setEvents(data ?? []);
      }
      setLoading(false);
    }

    fetchEvents();
  }, []);

  // Derived state: dihitung ulang setiap render dari events + category + search
  const filteredEvents = events.filter((event) => {
    const matchCategory = category === "all" || event.category === category;
    const matchSearch = event.title
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const form = e.currentTarget;
    const formData = new FormData(form);

    const title = formData.get("title").trim();
    const eventCategory = formData.get("category");
    const deadline = formData.get("deadline");
    const description = formData.get("description").trim();
    const image = formData.get("image").trim();

    const errors = [];
    if (title.length < 3) errors.push("Nama lomba minimal 3 karakter.");
    if (!eventCategory) errors.push("Kategori wajib dipilih.");
    if (!deadline) errors.push("Deadline wajib diisi.");
    if (deadline && new Date(deadline) < new Date(new Date().toDateString())) {
      errors.push("Deadline tidak boleh di masa lalu.");
    }

    if (errors.length > 0) {
      setFormError(errors.join(" "));
      return;
    }

    // Lomba baru selalu masuk sebagai 'pending' — belum tampil di publik
    const newEvent = {
      title,
      category: eventCategory,
      deadline,
      description: description || "Deskripsi belum tersedia.",
      image: image || null,
      status: "pending",
    };

    // Insert tanpa .select() karena publik tidak diizinkan membaca baris 'pending'
    const { error } = await supabase.from("events").insert([newEvent]);

    if (error) {
      setFormError(`Gagal menyimpan: ${error.message}`);
      return;
    }

    // Jangan tambahkan ke state events — data pending tidak tampil di publik
    setSuccessMessage("Lomba berhasil dikirim dan menunggu moderasi admin.");
    form.reset();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <header className="mb-8 border-b border-slate-200 pb-4">
          <h1 className="text-3xl font-bold text-slate-900">
            Direktori Info Lomba
          </h1>
          <p className="mt-1 text-slate-600">
            Temukan lomba untuk SD, SMP, SMA, dan Mahasiswa.
          </p>
        </header>

        <main>
          {/* Form tambah lomba */}
          <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold">Tambah Lomba Baru</h2>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="title" className="text-sm font-semibold">
                  Nama Lomba *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  required
                  minLength={3}
                  placeholder="Contoh: Olimpiade Sains Nasional 2026"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="category" className="text-sm font-semibold">
                  Kategori *
                </label>
                <select
                  id="category"
                  name="category"
                  required
                  defaultValue=""
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  <option value="">-- Pilih kategori --</option>
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="Mahasiswa">Mahasiswa</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="deadline" className="text-sm font-semibold">
                  Deadline *
                </label>
                <input
                  type="date"
                  id="deadline"
                  name="deadline"
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="description" className="text-sm font-semibold">
                  Deskripsi
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  placeholder="Deskripsi singkat lomba..."
                  className="rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="image" className="text-sm font-semibold">
                  URL Poster (opsional)
                </label>
                <input
                  type="url"
                  id="image"
                  name="image"
                  placeholder="https://..."
                  className="rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm text-red-600">
                  {formError}
                </p>
              )}

              {successMessage && (
                <p role="status" className="text-sm text-green-700">
                  {successMessage}
                </p>
              )}

              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-base font-medium text-white transition hover:bg-blue-700"
              >
                Tambah Lomba
              </button>
            </form>
          </section>

          {/* Kontrol filter & pencarian */}
          <section className="mb-6 flex flex-col gap-3">
            <label htmlFor="search" className="text-sm font-semibold">
              Cari lomba:
            </label>
            <input
              type="search"
              id="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nama lomba..."
              aria-label="Cari nama lomba"
              className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter kategori"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                    category === cat
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {cat === "all" ? "Semua" : cat}
                </button>
              ))}
            </div>
          </section>

          {/* Daftar lomba */}
          <h2 className="mb-4 text-xl font-semibold">Lomba Terbaru</h2>

          {loading ? (
            <p className="py-5 text-slate-500">Memuat lomba...</p>
          ) : filteredEvents.length === 0 ? (
            <p className="py-5 italic text-slate-500">
              Tidak ada lomba yang cocok dengan pencarian.
            </p>
          ) : (
            <div className="flex flex-wrap gap-4">
              {filteredEvents.map((event) => (
                <article
                  key={event.id}
                  className="flex-1 basis-[280px] rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h3 className="mb-2 text-lg font-semibold">{event.title}</h3>
                  <p className="mb-3 text-sm text-slate-500">
                    Kategori: <strong>{event.category}</strong> &middot;
                    Deadline:{" "}
                    <time dateTime={event.deadline}>
                      {formatDate(event.deadline)}
                    </time>
                  </p>

                  {event.image && (
                    <img
                      src={event.image}
                      alt={`Poster ${event.title}`}
                      className="mb-3 block h-auto w-full rounded-lg"
                    />
                  )}

                  <p className="mb-4">{event.description}</p>

                  <a
                    href="#"
                    className="inline-block rounded-md bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Lihat Detail
                  </a>
                </article>
              ))}
            </div>
          )}
        </main>

        <footer className="mt-10 border-t border-slate-200 pt-4 text-sm text-slate-500">
          <p>
            &copy; 2026 Muhamad Rafli &middot;{" "}
            <a href="/admin" className="hover:underline">
              Admin
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
