"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

function formatDate(isoDate) {
  if (!isoDate) return "-";
  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [actionError, setActionError] = useState("");
  const [filterStatus, setFilterStatus] = useState("pending");

  // 1. Cek sesi saat halaman dibuka + dengarkan perubahan auth
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setCheckingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession ?? null);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // 2. Setelah login, ambil semua event (termasuk pending & rejected)
  useEffect(() => {
    if (!session) {
      setEvents([]);
      return;
    }
    fetchAllEvents();
  }, [session]);

  async function fetchAllEvents() {
    setLoadingEvents(true);
    setActionError("");
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setActionError(`Gagal memuat data: ${error.message}`);
      setEvents([]);
    } else {
      setEvents(data ?? []);
    }
    setLoadingEvents(false);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setAuthError(error.message);
    } else {
      setEmail("");
      setPassword("");
    }
    setAuthLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setEvents([]);
    setActionError("");
  }

  async function updateStatus(id, newStatus) {
    setActionError("");
    const { error } = await supabase
      .from("events")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      setActionError(`Gagal mengubah status: ${error.message}`);
      return;
    }

    // Update state lokal tanpa refetch
    setEvents((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, status: newStatus } : ev))
    );
  }

  const filtered = events.filter((ev) =>
    filterStatus === "all" ? true : ev.status === filterStatus
  );

  // --- Render ---

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        Memeriksa sesi...
      </div>
    );
  }

  // Belum login → tampilkan form login
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center px-5">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="mb-1 text-xl font-bold text-slate-900">
            Login Admin
          </h1>
          <p className="mb-6 text-sm text-slate-500">
            Halaman ini hanya untuk moderator direktori lomba.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-sm font-semibold">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="password" className="text-sm font-semibold">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {authError && (
              <p role="alert" className="text-sm text-red-600">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {authLoading ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Sudah login → tampilkan dashboard moderasi
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-4xl px-5 py-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Dashboard Moderasi
            </h1>
            <p className="text-sm text-slate-500">
              Login sebagai <strong>{session.user.email}</strong>
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-100"
            >
              Lihat Situs
            </a>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-red-300 bg-white px-3 py-2 text-sm text-red-700 hover:bg-red-50"
            >
              Keluar
            </button>
          </div>
        </header>

        <main>
          <div className="mb-4 flex flex-wrap gap-2">
            {["pending", "published", "rejected", "all"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`rounded-full border px-3.5 py-1.5 text-sm capitalize transition ${
                  filterStatus === s
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {s === "all" ? "Semua" : s}
              </button>
            ))}
          </div>

          {actionError && (
            <p role="alert" className="mb-4 text-sm text-red-600">
              {actionError}
            </p>
          )}

          {loadingEvents ? (
            <p className="py-5 text-slate-500">Memuat data...</p>
          ) : filtered.length === 0 ? (
            <p className="py-5 italic text-slate-500">
              Tidak ada lomba dengan status ini.
            </p>
          ) : (
            <div className="space-y-4">
              {filtered.map((event) => (
                <article
                  key={event.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">{event.title}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        event.status === "published"
                          ? "bg-green-100 text-green-700"
                          : event.status === "pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {event.status}
                    </span>
                  </div>

                  <p className="mb-2 text-sm text-slate-500">
                    Kategori: <strong>{event.category}</strong> &middot;
                    Deadline: <time dateTime={event.deadline}>{formatDate(event.deadline)}</time>
                  </p>

                  {event.image && (
                    <img
                      src={event.image}
                      alt={`Poster ${event.title}`}
                      className="mb-3 block max-h-56 w-auto rounded-lg"
                    />
                  )}

                  <p className="mb-4">{event.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {event.status !== "published" && (
                      <button
                        onClick={() => updateStatus(event.id, "published")}
                        className="rounded-lg bg-green-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-green-700"
                      >
                        Approve
                      </button>
                    )}
                    {event.status !== "rejected" && (
                      <button
                        onClick={() => updateStatus(event.id, "rejected")}
                        className="rounded-lg border border-red-300 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                      >
                        Reject
                      </button>
                    )}
                    {event.status !== "pending" && (
                      <button
                        onClick={() => updateStatus(event.id, "pending")}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Kembalikan ke Pending
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}