"use client";

import { useState, useEffect } from "react";
import Modal from "./Modal";

interface Budget {
  id: string;
  name: string;
  amount: number;
  dueDayOfMonth: number;
  category: string | null;
}

interface OverviewWidgetProps {
  totalBalance: number;
  totalOutgoings: number;
  nextPayDate: string;
  daysUntilPayDay: number;
  budgets: Budget[];
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

function defaultChecked(budgets: Budget[], nextPayDate: string): Set<string> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayDay = today.getDate();
  const pay = new Date(nextPayDate);
  const payDay = pay.getDate();
  const sameMonth = pay.getMonth() === today.getMonth() && pay.getFullYear() === today.getFullYear();

  return new Set(
    budgets
      .filter((b) => {
        if (sameMonth) {
          // Pending: still to come this month and before/on pay date
          return b.dueDayOfMonth >= todayDay && b.dueDayOfMonth <= payDay;
        } else {
          // Pay date is in a future month: pending = rest of this month OR before/on pay date next month
          return b.dueDayOfMonth >= todayDay || b.dueDayOfMonth <= payDay;
        }
      })
      .map((b) => b.id)
  );
}

export default function OverviewWidget({
  totalBalance,
  totalOutgoings,
  nextPayDate,
  daysUntilPayDay,
  budgets,
}: OverviewWidgetProps) {
  const [showModal, setShowModal] = useState(true);
  const [checked, setChecked] = useState<Set<string>>(() => defaultChecked(budgets, nextPayDate));
  const [pendingTotal, setPendingTotal] = useState<number | null>(null);

  // Re-open modal if budgets change (page refresh)
  useEffect(() => {
    setShowModal(true);
    setChecked(defaultChecked(budgets, nextPayDate));
  }, []);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function confirm() {
    const total = budgets
      .filter((b) => checked.has(b.id))
      .reduce((sum, b) => sum + b.amount, 0);
    setPendingTotal(total);
    setShowModal(false);
  }

  // Current = balance minus what's already been logged
  const current = totalBalance - totalOutgoings;

  // Predicted = current minus pending budgets (once confirmed)
  const predicted = pendingTotal !== null ? current - pendingTotal : null;

  const displayValue = predicted ?? current;
  const spentAmount = totalOutgoings + (pendingTotal ?? 0);
  const spentPercent = Math.min((spentAmount / totalBalance) * 100, 100);

  const colour =
    spentPercent >= 90
      ? { text: "text-red-600", bg: "bg-red-500", badge: "bg-red-50 text-red-700 border-red-200" }
      : spentPercent >= 70
      ? { text: "text-amber-600", bg: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" }
      : { text: "text-emerald-600", bg: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  return (
    <>
      {showModal && (
        <Modal onClose={confirm}>
          <div className="flex flex-col">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-base font-semibold text-gray-900">Pending bills</h2>
                <p className="text-xs text-gray-500 mt-0.5">Check the ones still to come out this period.</p>
              </div>
              <button
                onClick={confirm}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Budget list */}
            {budgets.length === 0 ? (
              <p className="px-6 py-8 text-sm text-gray-500 text-center">
                No recurring budgets set up yet.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-100 max-h-80 overflow-y-auto">
                {budgets.map((budget) => (
                  <li key={budget.id}>
                    <label className="flex items-center gap-3 px-6 py-3.5 hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked.has(budget.id)}
                        onChange={() => toggle(budget.id)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{budget.name}</p>
                        <p className="text-xs text-gray-500">
                          {ordinal(budget.dueDayOfMonth)} of each month
                          {budget.category ? ` · ${budget.category}` : ""}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 shrink-0">
                        £{budget.amount.toFixed(2)}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}

            {/* Modal footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                <span className="font-medium text-gray-700">
                  £{budgets.filter((b) => checked.has(b.id)).reduce((s, b) => s + b.amount, 0).toFixed(2)}
                </span>
                {" "}still pending
              </p>
              <button
                onClick={confirm}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Dashboard display */}
      <div className="flex flex-col gap-6">
        {/* Main card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                {predicted !== null ? "After bills" : "Safe to spend"}
              </p>
              <p className={`text-5xl font-bold tracking-tight mt-1 ${colour.text}`}>
                £{displayValue.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${colour.badge}`}>
                {daysUntilPayDay === 0
                  ? "Pay day!"
                  : daysUntilPayDay === 1
                  ? "1 day to pay day"
                  : `${daysUntilPayDay} days to pay day`}
              </span>
              <button
                onClick={() => setShowModal(true)}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                Recalculate
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1.5">
              <span>£{spentAmount.toFixed(2)} committed</span>
              <span>£{totalBalance.toFixed(2)} balance</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${colour.bg}`}
                style={{ width: `${spentPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500">Right now</p>
            <p className="text-lg font-semibold text-gray-900 mt-1">
              £{current.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500">Logged outgoings</p>
            <p className="text-lg font-semibold text-gray-900 mt-1">
              £{totalOutgoings.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500">Next pay day</p>
            <p className="text-lg font-semibold text-gray-900 mt-1">
              {new Date(nextPayDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
