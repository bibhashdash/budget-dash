"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Budget {
  id: string;
  name: string;
  amount: number;
}

interface Outgoing {
  id: string;
  name: string;
  amount: number;
  date: string;
  budgetId: string | null;
  budget: { id: string; name: string } | null;
}

interface OutgoingListProps {
  initial: Outgoing[];
  budgets: Budget[];
  periodStart: string;
  periodEnd: string;
}

const emptyForm = { name: "", amount: "", date: "", budgetId: "" };

export default function OutgoingList({ initial, budgets, periodStart, periodEnd }: OutgoingListProps) {
  const router = useRouter();
  const [outgoings, setOutgoings] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openAdd() {
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function cancel() {
    setShowForm(false);
    setError(null);
  }

  function handleBudgetSelect(budgetId: string) {
    if (!budgetId) {
      setForm({ ...form, budgetId: "", name: "", amount: "" });
      return;
    }
    const budget = budgets.find((b) => b.id === budgetId);
    if (budget) {
      setForm({ ...form, budgetId, name: budget.name, amount: budget.amount.toString() });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const res = await fetch("/api/outgoings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        amount: parseFloat(form.amount),
        date: form.date,
        budgetId: form.budgetId || undefined,
      }),
    });

    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Something went wrong");
      return;
    }

    setOutgoings((prev) => [...prev, json.data]);
    cancel();
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/outgoings/${id}`, { method: "DELETE" });
    if (res.ok) {
      setOutgoings((prev) => prev.filter((o) => o.id !== id));
      router.refresh();
    }
  }

  const total = outgoings.reduce((sum, o) => sum + o.amount, 0);

  const periodLabel = `${new Date(periodStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${new Date(periodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Pay period: {periodLabel}</p>

      {outgoings.length > 0 && (
        <>
          <div className="flex flex-col gap-2">
            {outgoings.map((outgoing) => (
              <div
                key={outgoing.id}
                className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-gray-200"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-gray-900">{outgoing.name}</span>
                  <span className="text-xs text-gray-500">
                    {new Date(outgoing.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    {outgoing.budget ? ` · from budget` : " · one-off"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-900">
                    £{outgoing.amount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleDelete(outgoing.id)}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center px-4 py-2.5 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-sm font-medium text-gray-600">Total logged</span>
            <span className="text-sm font-semibold text-gray-900">£{total.toFixed(2)}</span>
          </div>
        </>
      )}

      {outgoings.length === 0 && !showForm && (
        <p className="text-sm text-gray-500">Nothing logged yet for this pay period.</p>
      )}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 p-4 bg-white rounded-lg border border-gray-200"
        >
          <h3 className="text-sm font-semibold text-gray-900">Add outgoing</h3>

          {budgets.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600" htmlFor="budgetSelect">
                From a budget (optional)
              </label>
              <select
                id="budgetSelect"
                value={form.budgetId}
                onChange={(e) => handleBudgetSelect(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white"
              >
                <option value="">— Enter manually —</option>
                {budgets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} (£{b.amount.toFixed(2)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
              <label className="text-xs font-medium text-gray-600" htmlFor="name">Name</label>
              <input
                id="name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Tesco shop"
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
              <label className="text-xs font-medium text-gray-600" htmlFor="out-amount">Amount</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
                <input
                  id="out-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0.00"
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
              <label className="text-xs font-medium text-gray-600" htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving…" : "Add outgoing"}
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
      ) : (
        <button
          onClick={openAdd}
          className="self-start flex items-center gap-1.5 px-4 py-2 rounded-lg border border-dashed border-gray-300 text-sm text-gray-500 hover:border-emerald-400 hover:text-emerald-600 transition-colors"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add outgoing
        </button>
      )}
    </div>
  );
}
