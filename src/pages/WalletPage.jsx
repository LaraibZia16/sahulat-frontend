import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Info, PlusCircle, Wallet } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { createIdempotencyKey, formatDateTime, formatPkr } from '../utils/formatters.js';

const PRESET_TOPUPS = [1000, 2500, 5000, 10000];

export function WalletPage() {
  const { refreshMe } = useAuth();
  const { lastBookingEvent, realtimeMode, realtimeTick, syncNow } = useSocket();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [unpaidBookings, setUnpaidBookings] = useState([]);
  const [topupAmount, setTopupAmount] = useState('2500');
  const [loading, setLoading] = useState(true);
  const [submittingTopup, setSubmittingTopup] = useState(false);
  const [payingId, setPayingId] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [wRes, bRes] = await Promise.all([api.get('/wallet'), api.get('/bookings')]);
      setWallet(wRes.data.wallet);
      setTransactions(wRes.data.transactions || []);
      setUnpaidBookings(
        (bRes.data.bookings || []).filter(
          (b) => b.paymentStatus === 'Unpaid' && b.status !== 'Cancelled'
        )
      );
    } catch (err) {
      showToast({
        title: 'Failed to load wallet',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (lastBookingEvent?.receivedAt || (realtimeMode === 'polling' && realtimeTick > 0)) {
      loadData();
      refreshMe();
    }
  }, [lastBookingEvent?.receivedAt, realtimeMode, realtimeTick, loadData, refreshMe]);

  const handleTopup = async (e) => {
    e.preventDefault();
    const numeric = Number(topupAmount);
    if (!Number.isInteger(numeric) || numeric <= 0) {
      showToast({
        title: 'Invalid amount',
        message: 'Enter a positive whole PKR amount.',
        variant: 'error',
      });
      return;
    }
    setSubmittingTopup(true);
    try {
      await api.post('/wallet/topup', { amountPkr: numeric });
      await Promise.all([loadData(), refreshMe(), syncNow()]);
      showToast({
        title: 'Simulated Top-Up Successful',
        message: `${formatPkr(numeric)} added to your Sahulat Wallet.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Top-up Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmittingTopup(false);
    }
  };

  const handlePayBooking = async (booking) => {
    setPayingId(booking._id);
    try {
      const key = createIdempotencyKey(`wallet-${booking._id}`);
      const { data } = await api.post(
        `/wallet/pay/${booking._id}`,
        {},
        { headers: { 'Idempotency-Key': key } }
      );
      await Promise.all([loadData(), refreshMe(), syncNow()]);
      showToast({
        title: 'Payment Confirmed',
        message: `Paid ${formatPkr(data.payment.amountPkr)} for ${booking.trackingNumber}.`,
        variant: 'success',
      });
      navigate(`/receipts/${booking._id}`);
    } catch (err) {
      showToast({
        title: 'Payment Error',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setPayingId('');
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Sahulat Wallet
            </h1>
            <p className="text-sm text-slate-500">
              Simulated in-app PKR wallet with idempotent booking payments and audit ledger.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            <Info className="h-3.5 w-3.5" />
            Simulated Demo Balance (No Real Money)
          </span>
        </div>

        {loading ? (
          <SkeletonRows rows={4} />
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Balance + Simulated Top-up Card */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-[#134E4A] p-6 text-white flex flex-col justify-between space-y-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-teal-200">
                      Available Balance
                    </span>
                    <Wallet className="h-5 w-5 text-[#F59E0B]" />
                  </div>
                  <p className="mt-2 font-mono text-4xl font-extrabold tabular-nums">
                    {formatPkr(wallet?.balancePkr || 0)}
                  </p>
                </div>

                <form onSubmit={handleTopup} className="space-y-3 border-t border-white/15 pt-4">
                  <label className="block text-xs font-semibold text-teal-100">
                    Simulated Top-Up Amount (PKR)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_TOPUPS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTopupAmount(String(amt))}
                        className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                          Number(topupAmount) === amt
                            ? 'bg-[#F59E0B] text-[#0F172A]'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        +{amt.toLocaleString('en-PK')}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 font-mono text-sm text-white placeholder-teal-200 focus:border-[#F59E0B] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingTopup}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-amber-400 whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      <PlusCircle className="h-4 w-4" />
                      {submittingTopup ? 'Adding...' : 'Add Funds'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Unpaid Bookings Ready to Pay */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Unpaid Bookings ({unpaidBookings.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Payment amount is server-verified directly from your booking record.
                </p>

                <div className="mt-4 space-y-3">
                  {unpaidBookings.length === 0 ? (
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-6 text-center text-sm text-slate-500">
                      All active bookings are settled.
                    </div>
                  ) : (
                    unpaidBookings.map((b) => (
                      <div
                        key={b._id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <span className="font-mono text-xs font-bold text-[#0F766E]">
                            {b.trackingNumber}
                          </span>
                          <p className="text-sm font-bold text-[#0F172A]">{b.serviceName}</p>
                          <p className="text-xs text-slate-500">
                            {b.providerName} · {b.area} · Status: {b.status}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">
                            {formatPkr(b.quotedPricePkr)}
                          </span>
                          <button
                            type="button"
                            disabled={payingId === b._id}
                            onClick={() => handlePayBooking(b)}
                            className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                          >
                            {payingId === b._id ? 'Paying...' : 'Pay Now'}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Transaction Ledger */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Transaction History
                  </h2>
                  <p className="text-xs text-slate-500">
                    Immutable simulated PKR wallet ledger entries.
                  </p>
                </div>
              </div>

              {transactions.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No wallet transactions yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="py-2.5 pr-4">Type</th>
                        <th className="py-2.5 pr-4">Description</th>
                        <th className="py-2.5 pr-4">Reference</th>
                        <th className="py-2.5 pr-4">Date</th>
                        <th className="py-2.5 text-right">Amount</th>
                        <th className="py-2.5 pl-4 text-right">Balance After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map((tx) => {
                        const isCredit = tx.type === 'TopUp' || tx.type === 'Refund';
                        return (
                          <tr key={tx._id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-4 font-semibold">
                              <span
                                className={`inline-flex items-center gap-1 text-xs ${
                                  isCredit ? 'text-emerald-700' : 'text-slate-700'
                                }`}
                              >
                                {isCredit ? (
                                  <ArrowDownLeft className="h-3.5 w-3.5" />
                                ) : (
                                  <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" />
                                )}
                                {tx.type}
                              </span>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-700">{tx.description}</td>
                            <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                              {tx.referenceId}
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                              {formatDateTime(tx.createdAt)}
                            </td>
                            <td
                              className={`py-3 text-right font-mono text-xs font-bold tabular-nums ${
                                isCredit ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {isCredit ? '+' : '-'}
                              {formatPkr(tx.amountPkr)}
                            </td>
                            <td className="py-3 pl-4 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                              {formatPkr(tx.balanceAfterPkr)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </CustomerLayout>
  );
}
