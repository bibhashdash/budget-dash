"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "./Modal";

interface BankAccount {
  id: string;
  name: string;
  balance: number;
  includeInSafeToSpend: boolean;
}

const emptyForm = { name: "", balance: "", includeInSafeToSpend: true };

export default function BankAccountList({ initial }: { initial: BankAccount[] }) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function openEdit(account: BankAccount) {
    setEditingId(account.id);
    setForm({
      name: account.name,
      balance: account.balance.toString(),
      includeInSafeToSpend: account.includeInSafeToSpend,
    });
    setError(null);
    setShowForm(true);
  }

  function cancel() {
    setShowForm(false);
    setEditingId(null);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const url = editingId ? `/api/bank-accounts/${editingId}` : "/api/bank-accounts";
    const method = editingId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        balance: parseFloat(form.balance),
        includeInSafeToSpend: form.includeInSafeToSpend,
      }),
    });

    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Something went wrong");
      return;
    }

    if (editingId) {
      setAccounts((prev) => prev.map((a) => (a.id === editingId ? json.data : a)));
    } else {
      setAccounts((prev) => [...prev, json.data]);
    }

    cancel();
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/bank-accounts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  }

  const includedTotal = accounts
    .filter((a) => a.includeInSafeToSpend)
    .reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Accounts</h1>
          <p className="text-gray-500 mt-1">Add your bank accounts and choose which ones count towards your safe to spend.</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors shrink-0 ml-4"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add account
        </button>
      </div>

      {accounts.length > 0 && (
        <>
          <div className="flex flex-col gap-2">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-gray-200"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${account.includeInSafeToSpend ? "bg-emerald-500" : "bg-gray-300"}`} />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-gray-900">{account.name}</span>
                    <span className="text-xs text-gray-500">
                      {account.includeInSafeToSpend ? "Included in safe to spend" : "Excluded"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-900">
                    £{account.balance.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
                  </span>
                  <button
                    onClick={() => openEdit(account)}
                    className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(account.id)}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center px-4 py-2.5 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-sm font-medium text-gray-600">Total included balance</span>
            <span className="text-sm font-semibold text-emerald-700">
              £{includedTotal.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </>
      )}

      {accounts.length === 0 && (
        <p className="text-sm text-gray-500">No accounts yet. Add one above.</p>
      )}

      {showForm && (
        <Modal onClose={cancel}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">
                {editingId ? "Edit account" : "Add account"}
              </h2>
              <button
                type="button"
                onClick={cancel}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="acc-name">Account name</label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  autoFocus
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Monzo"
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="acc-balance">Current balance</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
                  <input
                    id="acc-balance"
                    type="number"
                    step="0.01"
                    required
                    value={form.balance}
                    onChange={(e) => setForm({ ...form, balance: e.target.value })}
                    placeholder="0.00"
                    className="w-full pl-7 pr-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="col-span-2">
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer w-fit">
                  <input
                    type="checkbox"
                    checked={form.includeInSafeToSpend}
                    onChange={(e) => setForm({ ...form, includeInSafeToSpend: e.target.checked })}
                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Include in safe to spend
                </label>
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {saving ? "Saving…" : editingId ? "Update" : "Add account"}
              </button>
              <button
                type="button"
                onClick={cancel}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
