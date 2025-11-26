"use client";

import { useState } from "react";

type SummaryRow = {
  userName: string;
  projectName: string;
  totalMs: number;
};

type ProjectRow = {
  id: number;
  name: string;
  client: string | null;
  active: boolean;
};

type UserRow = {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
  active: boolean;
};

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts: string[] = [];
  if (hours) parts.push(hours + "h");
  if (minutes || !hours) parts.push(minutes + "m");
  return parts.join(" ");
}

export default function AdminClient({
  summary,
  projects: initialProjects,
  users: initialUsers
}: {
  summary: SummaryRow[];
  projects: ProjectRow[];
  users: UserRow[];
}) {
  const [projects, setProjects] = useState<ProjectRow[]>(initialProjects);
  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [newProjName, setNewProjName] = useState("");
  const [newProjClient, setNewProjClient] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserIsAdmin, setNewUserIsAdmin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleAddProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newProjName.trim(), client: newProjClient.trim() || null })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not create project");
        setSaving(false);
        return;
      }
      const data: ProjectRow = await res.json();
      setProjects((prev) => [...prev, data]);
      setNewProjName("");
      setNewProjClient("");
      setSaving(false);
    } catch (err) {
      console.error(err);
      setError("Unexpected error");
      setSaving(false);
    }
  }

  async function handleToggleProject(id: number) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/projects/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: id })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not update project");
        setSaving(false);
        return;
      }
      const data: ProjectRow = await res.json();
      setProjects((prev) =>
        prev.map((p) => (p.id === data.id ? data : p))
      );
      setSaving(false);
    } catch (err) {
      console.error(err);
      setError("Unexpected error");
      setSaving(false);
    }
  }

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          password: newUserPassword.trim(),
          isAdmin: newUserIsAdmin
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not create user");
        setSaving(false);
        return;
      }
      const data: UserRow = await res.json();
      setUsers((prev) => [...prev, data]);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserIsAdmin(false);
      setSaving(false);
    } catch (err) {
      console.error(err);
      setError("Unexpected error");
      setSaving(false);
    }
  }

  async function handleToggleUser(id: number) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not update user");
        setSaving(false);
        return;
      }
      const data: UserRow = await res.json();
      setUsers((prev) =>
        prev.map((u) => (u.id === data.id ? data : u))
      );
      setSaving(false);
    } catch (err) {
      console.error(err);
      setError("Unexpected error");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">This week&apos;s hours per user & project</h2>
        {summary.length === 0 ? (
          <p className="text-sm text-slate-600">No completed entries for this week yet.</p>
        ) : (
          <table className="w-full text-sm bg-white rounded-xl shadow overflow-hidden">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-500">
                <th className="py-2 px-3">User</th>
                <th className="py-2 px-3">Project</th>
                <th className="py-2 px-3">Total time</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((row, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="py-2 px-3">{row.userName}</td>
                  <td className="py-2 px-3">{row.projectName}</td>
                  <td className="py-2 px-3">{formatDuration(row.totalMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Projects</h2>
          <p className="text-xs text-slate-500">
            Inactive projects are hidden from users&apos; dropdowns but stay in reports.
          </p>
        </div>

        <form onSubmit={handleAddProject} className="bg-white rounded-xl shadow p-4 flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium mb-1">Project name</label>
            <input
              className="w-full"
              value={newProjName}
              onChange={(e) => setNewProjName(e.target.value)}
              placeholder="New project name"
              required
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium mb-1">Client (optional)</label>
            <input
              className="w-full"
              value={newProjClient}
              onChange={(e) => setNewProjClient(e.target.value)}
              placeholder="Client name"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving || !newProjName.trim()}
              className="bg-blue-600 text-white disabled:opacity-70"
            >
              Add project
            </button>
          </div>
        </form>

        <table className="w-full text-sm bg-white rounded-xl shadow overflow-hidden">
          <thead className="bg-slate-50 border-b">
            <tr className="text-left text-slate-500">
              <th className="py-2 px-3">Name</th>
              <th className="py-2 px-3">Client</th>
              <th className="py-2 px-3">Status</th>
              <th className="py-2 px-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id} className="border-b last:border-0">
                <td className="py-2 px-3">{p.name}</td>
                <td className="py-2 px-3">{p.client || "-"}</td>
                <td className="py-2 px-3">
                  {p.active ? (
                    <span className="text-green-600">Active</span>
                  ) : (
                    <span className="text-slate-500">Inactive</span>
                  )}
                </td>
                <td className="py-2 px-3">
                  <button
                    type="button"
                    onClick={() => handleToggleProject(p.id)}
                    disabled={saving}
                    className="text-xs border border-slate-300 px-2 py-1 rounded-md"
                  >
                    {p.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td className="py-2 px-3 text-sm text-slate-600" colSpan={4}>
                  No projects yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Users</h2>
          <p className="text-xs text-slate-500">
            Inactive users cannot log in but their past entries stay in reports.
          </p>
        </div>

        <form onSubmit={handleAddUser} className="bg-white rounded-xl shadow p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              className="w-full"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              required
              placeholder="Full name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              className="w-full"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              required
              type="email"
              placeholder="email@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              className="w-full"
              value={newUserPassword}
              onChange={(e) => setNewUserPassword(e.target.value)}
              required
              type="text"
              placeholder="password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Role</label>
            <div className="flex items-center gap-2 border border-slate-300 rounded-md px-3 py-2">
              <input
                id="newUserIsAdmin"
                type="checkbox"
                checked={newUserIsAdmin}
                onChange={(e) => setNewUserIsAdmin(e.target.checked)}
              />
              <label htmlFor="newUserIsAdmin" className="text-sm">
                Admin
              </label>
            </div>
          </div>
          <div className="md:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={saving || !newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()}
              className="bg-blue-600 text-white disabled:opacity-70"
            >
              Add user
            </button>
          </div>
        </form>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <table className="w-full text-sm bg-white rounded-xl shadow overflow-hidden">
          <thead className="bg-slate-50 border-b">
            <tr className="text-left text-slate-500">
              <th className="py-2 px-3">Name</th>
              <th className="py-2 px-3">Email</th>
              <th className="py-2 px-3">Role</th>
              <th className="py-2 px-3">Status</th>
              <th className="py-2 px-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="py-2 px-3">{u.name}</td>
                <td className="py-2 px-3">{u.email}</td>
                <td className="py-2 px-3">{u.isAdmin ? "Admin" : "User"}</td>
                <td className="py-2 px-3">
                  {u.active ? (
                    <span className="text-green-600">Active</span>
                  ) : (
                    <span className="text-slate-500">Inactive</span>
                  )}
                </td>
                <td className="py-2 px-3">
                  <button
                    type="button"
                    onClick={() => handleToggleUser(u.id)}
                    disabled={saving}
                    className="text-xs border border-slate-300 px-2 py-1 rounded-md"
                  >
                    {u.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td className="py-2 px-3 text-sm text-slate-600" colSpan={5}>
                  No users yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
