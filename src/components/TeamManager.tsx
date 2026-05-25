"use client";

import { useMemo, useState } from "react";
import { Plus, Save, ShieldCheck, Trash2, UserRound } from "lucide-react";

type TeamRole = "ADMIN" | "EMPLOYEE";

type TeamUser = {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  createdAt: string | Date;
  updatedAt: string | Date;
};

type FormState = {
  name: string;
  email: string;
  password: string;
  role: TeamRole;
};

const emptyForm: FormState = {
  name: "",
  email: "",
  password: "",
  role: "EMPLOYEE",
};

function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function TeamManager({ initialUsers, currentUserId }: { initialUsers: TeamUser[]; currentUserId: string }) {
  const [users, setUsers] = useState(initialUsers);
  const [selectedId, setSelectedId] = useState<string | null>(initialUsers[0]?.id || null);
  const [form, setForm] = useState<FormState>(() => {
    const first = initialUsers[0];
    return first ? { name: first.name, email: first.email, password: "", role: first.role } : emptyForm;
  });
  const [saving, setSaving] = useState(false);

  const selected = useMemo(() => users.find((user) => user.id === selectedId) || null, [selectedId, users]);

  function startNewUser() {
    setSelectedId(null);
    setForm(emptyForm);
  }

  function selectUser(user: TeamUser) {
    setSelectedId(user.id);
    setForm({ name: user.name, email: user.email, password: "", role: user.role });
  }

  async function saveUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      email: form.email,
      role: form.role,
      ...(form.password ? { password: form.password } : {}),
    };

    const response = await fetch(selected ? `/api/team/${selected.id}` : "/api/team", {
      method: selected ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selected ? payload : { ...payload, password: form.password }),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) {
      alert(data.error || "Unable to save team member.");
      return;
    }

    if (selected) {
      setUsers((items) => items.map((item) => (item.id === selected.id ? data.user : item)));
      setSelectedId(data.user.id);
    } else {
      setUsers((items) => [data.user, ...items]);
      setSelectedId(data.user.id);
    }
    setForm({ name: data.user.name, email: data.user.email, password: "", role: data.user.role });
  }

  async function deleteUser(user: TeamUser) {
    if (!confirm(`Delete ${user.name}? This removes their internal login access.`)) return;
    const response = await fetch(`/api/team/${user.id}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      alert(data.error || "Unable to delete team member.");
      return;
    }
    setUsers((items) => items.filter((item) => item.id !== user.id));
    startNewUser();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <section className="space-y-4">
        <button onClick={startNewUser} className="btn-primary w-full">
          <Plus size={18} />
          Add Team Member
        </button>

        {users.map((user) => (
          <button
            key={user.id}
            onClick={() => selectUser(user)}
            className={`glass-card flex w-full items-center gap-4 rounded-xl p-5 text-left shadow-panel transition hover:border-primary/40 ${
              selectedId === user.id ? "border-primary/60" : ""
            }`}
          >
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary">
              {user.role === "ADMIN" ? <ShieldCheck size={20} /> : <UserRound size={20} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{user.role}</span>
          </button>
        ))}
      </section>

      <form onSubmit={saveUser} className="glass-card rounded-xl p-6 shadow-panel">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold">{selected ? "Edit Team Member" : "Add Team Member"}</h2>
            <p className="text-sm text-muted">Manage internal admin and employee access.</p>
          </div>
          {selected ? (
            <button type="button" onClick={() => deleteUser(selected)} className="btn-secondary text-red-600" disabled={selected.id === currentUserId}>
              <Trash2 size={17} />
              Delete
            </button>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label>
            <span className="label">Name</span>
            <input className="input" value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} required minLength={2} />
          </label>
          <label>
            <span className="label">Email</span>
            <input className="input" type="email" value={form.email} onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))} required />
          </label>
          <label>
            <span className="label">{selected ? "New Password" : "Temporary Password"}</span>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(event) => setForm((value) => ({ ...value, password: event.target.value }))}
              required={!selected}
              minLength={8}
              placeholder={selected ? "Leave blank to keep current password" : ""}
            />
          </label>
          <label>
            <span className="label">Role</span>
            <select className="input" value={form.role} onChange={(event) => setForm((value) => ({ ...value, role: event.target.value as TeamRole }))}>
              <option value="ADMIN">Admin</option>
              <option value="EMPLOYEE">Employee</option>
            </select>
          </label>
        </div>

        {selected ? (
          <div className="mt-5 rounded-lg border border-line bg-surface-low p-4 text-sm text-muted">
            Created {formatDate(selected.createdAt)}. Last updated {formatDate(selected.updatedAt)}.
          </div>
        ) : null}

        <button className="btn-primary mt-6" disabled={saving}>
          <Save size={18} />
          {saving ? "Saving..." : selected ? "Save Team Member" : "Create Team Member"}
        </button>
      </form>
    </div>
  );
}
