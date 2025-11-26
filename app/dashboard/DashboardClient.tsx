"use client";

import { useState } from "react";
import Link from "next/link";

type UserInfo = {
  id: number;
  name: string;
  isAdmin: boolean;
};

type ProjectInfo = {
  id: number;
  name: string;
  client: string;
};

type EntryInfo = {
  id: number;
  projectName: string;
  start: string;
  end: string | null;
};

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function diffMs(startIso: string, endIso: string | null) {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  return Math.max(0, end - start);
}

function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts: string[] = [];
  if (hours) parts.push(hours + "h");
  if (minutes || !hours) parts.push(minutes + "m");
  return parts.join(" ");
}

export default function DashboardClient({
  user,
  projects,
  initialEntries
}: {
  user: UserInfo;
  projects: ProjectInfo[];
  initialEntries: EntryInfo[];
}) {
  const [currentProjectId, setCurrentProjectId] = useState<number | null>(projects[0]?.id ?? null);
  const [entries, setEntries] = useState<EntryInfo[]>(initialEntries);
  const [activeEntryId, setActiveEntryId] = useState<number | null>(
    initialEntries.find((e) => e.end === null)?.id ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeEntry = entries.find((e) => e.id === activeEntryId) ?? null;

  async function handleStart() {
    if (!currentProjectId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/time/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: currentProjectId })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not start timer");
        setLoading(false);
        return;
      }
      const data = await res.json();
      const newEntry: EntryInfo = {
        id: data.id,
        projectName: data.projectName,
        start: data.start,
        end: null
      };
      setEntries((prev) => [...prev, newEntry]);
      setActiveEntryId(newEntry.id);
      setLoading(false);
    } catch (e) {
      console.error(e);
      setError("Unexpected error");
      setLoading(false);
    }
  }

  async function handleStop() {
    if (!activeEntryId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/time/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId: activeEntryId })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not stop timer");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setEntries((prev) =>
        prev.map((e) =>
          e.id === data.id
            ? { ...e, end: data.end }
            : e
        )
      );
      setActiveEntryId(null);
      setLoading(false);
    } catch (e) {
      console.error(e);
      setError("Unexpected error");
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }

  const totalMsToday = entries.reduce((acc, e) => acc + diffMs(e.start, e.end), 0);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Hello, {user.name}</h1>
          <p className="text-sm text-slate-600">
            Track how many hours you spend on each project.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {user.isAdmin && (
            <Link
              href="/admin"
              className="text-sm bg-slate-800 text-white px-3 py-1.5 rounded-md"
            >
              Admin view
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="text-sm border border-slate-300 px-3 py-1.5 rounded-md"
          >
            Log out
          </button>
        </div>
      </header>

      <section className="bg-white rounded-xl shadow p-4 space-y-4">
        <h2 className="text-lg font-semibold">Current session</h2>
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium mb-1">Project</label>
            <select
              value={currentProjectId ?? ""}
              onChange={(e) => setCurrentProjectId(Number(e.target.value))}
              disabled={!!activeEntry}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.client ? `(${p.client})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            {!activeEntry ? (
              <button
                onClick={handleStart}
                disabled={loading || !currentProjectId}
                className="bg-green-600 text-white disabled:opacity-70"
              >
                Start
              </button>
            ) : (
              <button
                onClick={handleStop}
                disabled={loading}
                className="bg-red-600 text-white disabled:opacity-70"
              >
                Stop
              </button>
            )}
          </div>
        </div>
        {activeEntry && (
          <p className="text-sm text-slate-700">
            Tracking on <strong>{activeEntry.projectName}</strong> since{" "}
            {formatTime(activeEntry.start)} (refresh page to update duration).
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </section>

      <section className="bg-white rounded-xl shadow p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Today&apos;s entries</h2>
          <div className="text-sm text-slate-700">
            Total today: <strong>{formatDuration(totalMsToday)}</strong>
          </div>
        </div>
        {entries.length === 0 ? (
          <p className="text-sm text-slate-600">No entries yet today.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b">
                <th className="py-2">Project</th>
                <th className="py-2">Start</th>
                <th className="py-2">End</th>
                <th className="py-2">Duration</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => {
                const ms = diffMs(e.start, e.end);
                return (
                  <tr key={e.id} className="border-b last:border-0">
                    <td className="py-2">{e.projectName}</td>
                    <td className="py-2">{formatTime(e.start)}</td>
                    <td className="py-2">
                      {e.end ? formatTime(e.end) : <span className="text-amber-600">Running</span>}
                    </td>
                    <td className="py-2">{formatDuration(ms)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
