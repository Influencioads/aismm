"use client";

import { useState } from "react";
import { Building2, Plus, Save, Trash2, Upload } from "lucide-react";

type Client = {
  id: string;
  name: string;
  industry: string;
  logoUrl?: string | null;
  brandColors: string[];
  fonts: string[];
  guidelinesText?: string | null;
  memoryInstructions?: string | null;
  ideationRules?: IdeationRule[];
  _count?: { assets: number; generations: number };
};

type IdeationRule = {
  id: string;
  category: string;
  instruction: string;
  required: boolean;
  appliesTo: string;
  active: boolean;
};

const ideationCategories = ["LOCATION", "PHONE", "ORGANIC_POSTING", "CLAIMS", "LANGUAGE", "CTA", "LOCAL_AREA", "DISCLAIMER", "OTHER"];
const appliesToOptions = ["BOTH", "AD", "ORGANIC"];

export function ClientManager({ initialClients }: { initialClients: Client[] }) {
  const [clients, setClients] = useState(initialClients);
  const [selected, setSelected] = useState<Client | null>(initialClients[0] || null);
  const [saving, setSaving] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [newRule, setNewRule] = useState({ category: "OTHER", appliesTo: "BOTH", required: true, instruction: "" });

  async function saveClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    if (!selected) {
      if (!logoFile) {
        setSaving(false);
        return alert("Client logo is required.");
      }

      form.set("logoFile", logoFile);
      const response = await fetch("/api/clients/with-logo", {
        method: "POST",
        body: form,
      });
      const data = await response.json();
      setSaving(false);
      if (!response.ok) return alert(data.error || "Unable to save client.");
      setClients((items) => [data.client, ...items]);
      setSelected(data.client);
      setLogoFile(null);
      setLogoPreview("");
      return;
    }

    if (!selected.logoUrl) {
      setSaving(false);
      return alert("Client logo is required before saving.");
    }

    const payload = {
      name: String(form.get("name") || ""),
      industry: String(form.get("industry") || ""),
      logoUrl: selected?.logoUrl || null,
      brandColors: String(form.get("brandColors") || "").split(",").map((v) => v.trim()).filter(Boolean),
      fonts: String(form.get("fonts") || "").split(",").map((v) => v.trim()).filter(Boolean),
      guidelinesText: String(form.get("guidelinesText") || ""),
      memoryInstructions: String(form.get("memoryInstructions") || ""),
    };

    const response = await fetch(`/api/clients/${selected.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) return alert(data.error || "Unable to save client.");

    setClients((items) => items.map((item) => (item.id === selected.id ? data.client : item)));
    setSelected(data.client);
  }

  async function addIdeationRule() {
    if (!selected || !newRule.instruction.trim()) return;
    const response = await fetch(`/api/clients/${selected.id}/ideation-rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newRule),
    });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "Unable to add ideation rule.");
    const updated = { ...selected, ideationRules: [data.rule, ...(selected.ideationRules || [])] };
    setSelected(updated);
    setClients((items) => items.map((item) => (item.id === selected.id ? updated : item)));
    setNewRule({ category: "OTHER", appliesTo: "BOTH", required: true, instruction: "" });
  }

  async function updateIdeationRule(rule: IdeationRule, patch: Partial<IdeationRule>) {
    if (!selected) return;
    const response = await fetch(`/api/clients/${selected.id}/ideation-rules/${rule.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...rule, ...patch }),
    });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "Unable to update rule.");
    const updated = { ...selected, ideationRules: (selected.ideationRules || []).map((item) => (item.id === rule.id ? data.rule : item)) };
    setSelected(updated);
    setClients((items) => items.map((item) => (item.id === selected.id ? updated : item)));
  }

  async function deleteIdeationRule(rule: IdeationRule) {
    if (!selected) return;
    const response = await fetch(`/api/clients/${selected.id}/ideation-rules/${rule.id}`, { method: "DELETE" });
    if (!response.ok) return alert("Unable to delete rule.");
    const updated = { ...selected, ideationRules: (selected.ideationRules || []).filter((item) => item.id !== rule.id) };
    setSelected(updated);
    setClients((items) => items.map((item) => (item.id === selected.id ? updated : item)));
  }

  async function deleteClient(client: Client) {
    if (!confirm(`Delete ${client.name}? This also removes their assets and history.`)) return;
    await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
    setClients((items) => items.filter((item) => item.id !== client.id));
    setSelected(null);
    setLogoFile(null);
    setLogoPreview("");
  }

  async function uploadLogo(file: File) {
    if (!selected) return;
    const form = new FormData();
    form.append("clientId", selected.id);
    form.append("type", "LOGO");
    form.append("file", file);
    const response = await fetch("/api/assets/upload", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "Upload failed.");
    const updated = { ...selected, logoUrl: data.asset.url };
    setSelected(updated);
    setClients((items) => items.map((item) => (item.id === selected.id ? updated : item)));
  }

  async function uploadReference(file: File) {
    if (!selected) return;
    const form = new FormData();
    form.append("clientId", selected.id);
    form.append("type", "REFERENCE");
    form.append("file", file);
    const response = await fetch("/api/assets/upload", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "Reference upload failed.");
    alert("Reference image uploaded.");
  }

  function startNewClient() {
    setSelected(null);
    setLogoFile(null);
    setLogoPreview("");
  }

  function chooseCreateLogo(file: File | undefined) {
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <section className="space-y-4">
        <button onClick={startNewClient} className="btn-primary w-full">
          <Plus size={18} />
          Add Client
        </button>
        {clients.map((client) => (
          <button
            key={client.id}
            onClick={() => {
              setSelected(client);
              setLogoFile(null);
              setLogoPreview("");
            }}
            className="glass-card flex w-full items-center gap-4 rounded-xl p-5 text-left shadow-panel transition hover:border-primary/40"
          >
            <div className="grid h-14 w-14 place-items-center overflow-hidden rounded-lg bg-surface-low text-primary">
              {client.logoUrl ? <img src={client.logoUrl} alt="" className="h-full w-full object-contain" /> : <Building2 />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold">{client.name}</p>
              <p className="text-sm text-muted">{client.industry}</p>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{client._count?.generations || 0}</span>
          </button>
        ))}
      </section>

      <form key={selected?.id || "new-client"} onSubmit={saveClient} className="glass-card rounded-xl p-6 shadow-panel">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold">{selected ? "Edit Client Brand Kit" : "Add Client"}</h2>
            <p className="text-sm text-muted">Logos, colors, fonts, guidelines, and references feed the prompt builder.</p>
          </div>
          {selected ? (
            <button type="button" onClick={() => deleteClient(selected)} className="btn-secondary text-red-600">
              <Trash2 size={17} />
              Delete
            </button>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Client name</label>
            <input className="input" name="name" defaultValue={selected?.name || ""} required />
          </div>
          <div>
            <label className="label">Industry</label>
            <input className="input" name="industry" defaultValue={selected?.industry || ""} required />
          </div>
          <div>
            <label className="label">Brand colors</label>
            <input className="input" name="brandColors" defaultValue={selected?.brandColors.join(", ") || "#07070B, #FF2DAA"} />
          </div>
          <div>
            <label className="label">Fonts</label>
            <input className="input" name="fonts" defaultValue={selected?.fonts.join(", ") || "Inter"} />
          </div>
        </div>

        <div className="mt-4">
          <label className="label">Brand guidelines text</label>
          <textarea className="input min-h-32" name="guidelinesText" defaultValue={selected?.guidelinesText || ""} required />
        </div>

        <div className="mt-4">
          <label className="label">Client Memory</label>
          <textarea
            className="input min-h-28"
            name="memoryInstructions"
            defaultValue={selected?.memoryInstructions || ""}
            placeholder="Persistent creative instructions for this client, e.g. avoid dark backgrounds, use formal Marathi, prefer premium lifestyle visuals."
          />
          <p className="mt-2 text-xs font-semibold text-muted">Saved memory is automatically included in future creative plans for this client.</p>
        </div>

        {selected ? (
          <div className="mt-4 rounded-xl border border-line bg-surface-low/70 p-5">
            <h3 className="mb-2 font-extrabold text-primary">Ideation Rules</h3>
            <p className="mb-4 text-xs font-semibold text-muted">Client suggestions like phone, location, organic posting tone, disclaimers, and local area rules are treated separately from brand memory.</p>
            <div className="grid gap-3 md:grid-cols-[160px_130px_110px_1fr_auto]">
              <select className="input" value={newRule.category} onChange={(event) => setNewRule((rule) => ({ ...rule, category: event.target.value }))}>
                {ideationCategories.map((item) => <option key={item}>{item}</option>)}
              </select>
              <select className="input" value={newRule.appliesTo} onChange={(event) => setNewRule((rule) => ({ ...rule, appliesTo: event.target.value }))}>
                {appliesToOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
              <label className="flex items-center gap-2 rounded-lg border border-line bg-surface-low px-3 py-2 text-xs font-bold">
                <input type="checkbox" checked={newRule.required} onChange={(event) => setNewRule((rule) => ({ ...rule, required: event.target.checked }))} />
                Required
              </label>
              <input className="input" placeholder="e.g. Always add phone number and Andheri West location" value={newRule.instruction} onChange={(event) => setNewRule((rule) => ({ ...rule, instruction: event.target.value }))} />
              <button type="button" className="btn-secondary" onClick={addIdeationRule}>Add</button>
            </div>
            <div className="mt-4 space-y-3">
              {(selected.ideationRules || []).map((rule) => (
                <div key={rule.id} className="rounded-lg border border-line bg-black/25 p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded bg-primary/15 px-2 py-1 text-xs font-bold text-primary">{rule.category}</span>
                    <span className="rounded bg-surface-mid px-2 py-1 text-xs font-bold text-muted">{rule.appliesTo}</span>
                    <label className="flex items-center gap-2 text-xs font-bold text-muted">
                      <input type="checkbox" checked={rule.required} onChange={(event) => updateIdeationRule(rule, { required: event.target.checked })} />
                      Required
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold text-muted">
                      <input type="checkbox" checked={rule.active} onChange={(event) => updateIdeationRule(rule, { active: event.target.checked })} />
                      Active
                    </label>
                    <button type="button" className="ml-auto text-xs font-bold text-red-300" onClick={() => deleteIdeationRule(rule)}>Delete</button>
                  </div>
                  <textarea className="input min-h-16" value={rule.instruction} onChange={(event) => updateIdeationRule(rule, { instruction: event.target.value })} />
                </div>
              ))}
              {!selected.ideationRules?.length ? <p className="text-xs font-semibold text-muted">No ideation rules yet.</p> : null}
            </div>
          </div>
        ) : null}

        <div className="mt-5 rounded-xl border border-dashed border-line bg-surface-low/70 p-5">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-lg bg-black/50 text-primary shadow-sm">
              {selected?.logoUrl || logoPreview ? (
                <img src={selected?.logoUrl || logoPreview} alt="" className="h-full w-full object-contain" />
              ) : (
                <Building2 />
              )}
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 text-sm font-bold text-primary">
              <Upload size={18} />
              {selected ? "Replace logo" : "Upload required logo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                required={!selected}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (selected && file) {
                    uploadLogo(file);
                  } else {
                    chooseCreateLogo(file);
                  }
                }}
              />
            </label>
            <p className="text-xs font-semibold text-muted">Logo is required for client creation and AI creative generation.</p>
          </div>
        </div>

        {selected ? (
          <div className="mt-4 rounded-xl border border-line bg-surface-low/70 p-5">
            <label className="flex cursor-pointer items-center justify-center gap-2 text-sm font-bold text-primary">
              <Upload size={18} />
              Upload reference image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => event.target.files?.[0] && uploadReference(event.target.files[0])}
              />
            </label>
            <p className="mt-2 text-center text-xs font-semibold text-muted">Saved references stay in the client asset library. Temporary generation references are uploaded on Generate Creative.</p>
          </div>
        ) : null}

        <button className="btn-primary mt-6" disabled={saving}>
          <Save size={18} />
          {saving ? "Saving..." : "Save Client"}
        </button>
      </form>
    </div>
  );
}
