import { LedgerTransaction, ServiceResult, TransactionType } from '../types';
import { STARTING_CREDITS } from '../utils/validation';

export interface WalletSummary {
  startingCredits: number;
  currentBalance: number;
  totalEarned: number;
  totalSpent: number;
  totalRefunded: number;
  memberTransactions: LedgerTransaction[];
}

export function generateTransactionId(): string {
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timePart = String(Date.now()).slice(-5);
  return `TXN-${timePart}${randomPart}`;
}

export function calculateMemberBalance(
  memberId: string,
  transactions: LedgerTransaction[]
): number {
  const ledgerSum = transactions
    .filter((tx) => tx.memberId === memberId)
    .reduce((acc, tx) => acc + tx.amount, 0);
  return STARTING_CREDITS + ledgerSum;
}

export function getWalletSummary(
  memberId: string,
  transactions: LedgerTransaction[]
): WalletSummary {
  const memberTransactions = transactions
    .filter((tx) => tx.memberId === memberId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  let totalEarned = 0;
  let totalSpent = 0;
  let totalRefunded = 0;

  for (const tx of memberTransactions) {
    if (tx.type === 'MENTOR_EARNINGS') {
      totalEarned += tx.amount;
    } else if (tx.type === 'BOOKING_DEDUCTION') {
      totalSpent += Math.abs(tx.amount);
    } else if (tx.type === 'CANCELLATION_REFUND') {
      totalRefunded += tx.amount;
    }
  }

  const currentBalance = calculateMemberBalance(memberId, transactions);

  return {
    startingCredits: STARTING_CREDITS,
    currentBalance,
    totalEarned,
    totalSpent,
    totalRefunded,
    memberTransactions,
  };
}

export function createLedgerEntry(params: {
  memberId: string;
  bookingId: string;
  type: TransactionType;
  description: string;
  amount: number;
  existingTransactions: LedgerTransaction[];
  createdAt?: string;
}): ServiceResult<LedgerTransaction> {
  const {
    memberId,
    bookingId,
    type,
    description,
    amount,
    existingTransactions,
    createdAt,
  } = params;

  if (type === 'BOOKING_DEDUCTION' && amount >= 0) {
    return { success: false, error: 'Booking deduction must be a negative credit amount.' };
  }

  if (
    (type === 'CANCELLATION_REFUND' || type === 'MENTOR_EARNINGS') &&
    amount <= 0
  ) {
    return { success: false, error: 'Refunds and earnings must be positive credit amounts.' };
  }

  const duplicate = existingTransactions.some(
    (tx) => tx.bookingId === bookingId && tx.type === type && tx.memberId === memberId
  );
  if (duplicate) {
    return {
      success: false,
      error: `Duplicate ${type.toLowerCase().replace('_', ' ')} prevented for booking ${bookingId}.`,
    };
  }

  const currentBalance = calculateMemberBalance(memberId, existingTransactions);
  if (currentBalance + amount < 0) {
    return {
      success: false,
      error: 'Transaction rejected: wallet balance cannot become negative.',
    };
  }

  const entry: LedgerTransaction = {
    id: generateTransactionId(),
    memberId,
    bookingId,
    type,
    description,
    amount,
    createdAt: createdAt ?? new Date().toISOString(),
  };

  return { success: true, data: entry };
}
