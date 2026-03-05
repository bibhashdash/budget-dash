"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "./Modal";

interface Budget {
  id: string;
  name: string;
  amount: number;
  dueDayOfMonth: number;
  category: string | null;
}

const emptyForm = { name: "", amount: "", dueDayOfMonth: "", category: "" };

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

function getNextDueDate(day: number): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(today.getFullYear(), today.getMonth(), day);
  if (d < today) d.setMonth(d.getMonth() + 1);
  return d;
}

export default function BudgetList({ initial }: { initial: Budget[] }) {
  const router = useRouter();
  const [budgets, setBudgets] = useState(initial);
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

  function openEdit(budget: Budget) {
    setEditingId(budget.id);
    setForm({
      name: budget.name,
      amount: budget.amount.toString(),
      dueDayOfMonth: budget.dueDayOfMonth.toString(),
      category: budget.category ?? "",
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

    const url = editingId ? `/api/budgets/${editingId}` : "/api/budgets";
    const method = editingId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        amount: parseFloat(form.amount),
        dueDayOfMonth: parseInt(form.dueDayOfMonth, 10),
        category: form.category || undefined,
      }),
    });

    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Something went wrong");
      return;
    }

    if (editingId) {
      setBudgets((prev) => prev.map((b) => (b.id === editingId ? json.data : b)));
    } else {
      setBudgets((prev) => [...prev, json.data]);
    }

    cancel();
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/budgets/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      router.refresh();
    }
  }

  const total = budgets.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Budgets</h1>
          <p className="text-gray-500 mt-1">Your recurring bills and commitments.</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors shrink-0 ml-4"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add budget
        </button>
      </div>

      {budgets.length > 0 && (
        <>
          <div className="flex flex-col gap-2">
            {budgets.map((budget) => {
              const nextDue = getNextDueDate(budget.dueDayOfMonth);
              const nextDueStr = nextDue.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
              return (
                <div
                  key={budget.id}
                  className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-gray-200"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-gray-900">{budget.name}</span>
                    <span className="text-xs text-gray-500">
                      {ordinal(budget.dueDayOfMonth)} of each month · next {nextDueStr}
                      {budget.category ? ` · ${budget.category}` : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-900">
                      £{budget.amount.toFixed(2)}
                    </span>
                    <button
                      onClick={() => openEdit(budget)}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(budget.id)}
                      className="text-xs text-red-400 hover:text-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between items-center px-4 py-2.5 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-sm font-medium text-gray-600">Total committed</span>
            <span className="text-sm font-semibold text-gray-900">£{total.toFixed(2)}</span>
          </div>
        </>
      )}

      {budgets.length === 0 && (
        <p className="text-sm text-gray-500">No budgets yet. Add your first recurring expense above.</p>
      )}

      {showForm && (
        <Modal onClose={cancel}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">
                {editingId ? "Edit budget" : "Add budget"}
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
                <label className="text-xs font-medium text-gray-600" htmlFor="name">Name</label>
                <input
                  id="name"
                  type="text"
                  required
                  autoFocus
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Rent"
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="amount">Amount</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
                  <input
                    id="amount"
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
                <label className="text-xs font-medium text-gray-600" htmlFor="dueDayOfMonth">Day of month</label>
                <input
                  id="dueDayOfMonth"
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={form.dueDayOfMonth}
                  onChange={(e) => setForm({ ...form, dueDayOfMonth: e.target.value })}
                  placeholder="e.g. 1"
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="category">Category (optional)</label>
                <input
                  id="category"
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Housing"
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {saving ? "Saving…" : editingId ? "Update" : "Add budget"}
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
