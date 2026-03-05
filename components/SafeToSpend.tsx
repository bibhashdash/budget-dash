"use client";

interface SafeToSpendProps {
  totalBalance: number;
  totalOutgoings: number;
  nextPayDate: string;
  daysUntilPayDay: number;
}

export default function SafeToSpend({
  totalBalance,
  totalOutgoings,
  nextPayDate,
  daysUntilPayDay,
}: SafeToSpendProps) {
  const safeToSpend = totalBalance - totalOutgoings;
  const spentPercent = Math.min((totalOutgoings / totalBalance) * 100, 100);

  const colour =
    spentPercent >= 90
      ? { text: "text-red-600", bg: "bg-red-500", badge: "bg-red-50 text-red-700 border-red-200" }
      : spentPercent >= 70
      ? { text: "text-amber-600", bg: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" }
      : { text: "text-emerald-600", bg: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  return (
    <div className="flex flex-col gap-6">
      {/* Main card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Safe to spend</p>
            <p className={`text-5xl font-bold tracking-tight mt-1 ${colour.text}`}>
              £{safeToSpend.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${colour.badge}`}>
            {daysUntilPayDay === 0
              ? "Pay day!"
              : daysUntilPayDay === 1
              ? "1 day to pay day"
              : `${daysUntilPayDay} days to pay day`}
          </span>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-gray-400 mb-1.5">
            <span>£{totalOutgoings.toFixed(2)} spent</span>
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

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-medium text-gray-500">Balance</p>
          <p className="text-lg font-semibold text-gray-900 mt-1">
            £{totalBalance.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-medium text-gray-500">Outgoings</p>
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
  );
}
