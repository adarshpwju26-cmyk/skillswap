import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Compass, Wallet as WalletIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TransactionType } from '../types';
import { formatDateTimeDisplay } from '../utils/validation';

const TX_TYPE_LABELS: Record<TransactionType, string> = {
  BOOKING_DEDUCTION: 'Booking deduction',
  CANCELLATION_REFUND: 'Cancellation refund',
  MENTOR_EARNINGS: 'Mentor earnings',
};

export function Wallet() {
  const { currentMember, wallet } = useApp();
  const [filterType, setFilterType] = useState<'ALL' | TransactionType>('ALL');

  const filteredTransactions = useMemo(() => {
    if (filterType === 'ALL') return wallet.memberTransactions;
    return wallet.memberTransactions.filter((tx) => tx.type === filterType);
  }, [wallet.memberTransactions, filterType]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#171717]">
            Credit Wallet
          </h2>
          <p className="mt-0.5 text-sm text-[#737373]">
            Ledger-derived time-credit balance for {currentMember.name}.
          </p>
        </div>
        <p className="font-mono text-xs text-[#737373] tabular-nums">
          Balance = {wallet.startingCredits} starting + sum(ledger entries)
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">Current Balance</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#172554] tabular-nums">
            {wallet.currentBalance}
            <span className="ml-1.5 text-xs font-normal text-[#737373]">
              credits
            </span>
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Starting allocation: {wallet.startingCredits} cr
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Total Credits Earned
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
            +{wallet.totalEarned}
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            From completed mentor sessions
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Total Credits Spent
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#171717] tabular-nums">
            {wallet.totalSpent}
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Across all session bookings
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Cancellation Refunds
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#6366F1] tabular-nums">
            +{wallet.totalRefunded}
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Returned per cancellation policy
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-[#E5E7EB] bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">
              Transaction History
            </h3>
            <p className="text-xs text-[#737373]">
              Every credit deduction, refund, and mentor payout is immutably recorded.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F8F9FA] p-1">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'BOOKING_DEDUCTION', label: 'Deductions' },
                { id: 'CANCELLATION_REFUND', label: 'Refunds' },
                { id: 'MENTOR_EARNINGS', label: 'Earnings' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterType === tab.id
                    ? 'bg-white text-[#171717] shadow-sm'
                    : 'text-[#737373] hover:text-[#171717]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <WalletIcon className="h-8 w-8 text-[#737373]/50" />
            <p className="mt-3 text-sm font-medium text-[#171717]">
              No ledger transactions yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#737373]">
              Your account begins with 10 time credits. Book a skill session or teach a peer to record ledger activity.
            </p>
            <Link
              to="/marketplace"
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#172554] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1e3a8a]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Browse Marketplace</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs font-medium text-[#737373]">
                  <th className="px-5 py-3">Transaction ID</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredTransactions.map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-[#F8F9FA]/70"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-medium text-[#172554] tabular-nums whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-[#171717]">
                        {tx.description}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#737373] whitespace-nowrap">
                        {TX_TYPE_LABELS[tx.type]}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#737373] whitespace-nowrap tabular-nums">
                        {formatDateTimeDisplay(tx.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold whitespace-nowrap tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isPositive ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {isPositive ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {isPositive ? `+${tx.amount}` : tx.amount} cr
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
