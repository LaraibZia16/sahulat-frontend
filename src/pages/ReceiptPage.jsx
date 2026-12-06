import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api, { extractErrorMessage } from '../services/api.js';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { formatDateTime, formatPkr } from '../utils/formatters.js';

export function ReceiptPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/wallet/receipts/${bookingId}`)
      .then((res) => {
        if (active) setReceipt(res.data.receipt);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId]);

  const publicOrigin =
    (import.meta.env.VITE_PUBLIC_APP_URL || '').replace(/\/+$/, '') || window.location.origin;
  const qrUrl = receipt ? `${publicOrigin}${receipt.publicTrackPath}` : '';

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-xl space-y-4">
        <button
          type="button"
          onClick={() => navigate(`/bookings/${bookingId}`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F766E] no-print"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Booking
        </button>

        {loading ? (
          <SkeletonRows rows={4} />
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : receipt ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2 border-b border-slate-100 pb-6">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Payment Receipt
              </p>
              <h1 className="font-display text-2xl font-extrabold text-emerald-700">
                Payment Successful
              </h1>
              <p className="font-mono text-sm font-semibold text-[#0F172A]">
                Booking #{receipt.trackingNumber}
              </p>
              {receipt.isSimulated ? (
                <p className="text-xs font-medium text-amber-700">
                  Simulated Sahulat Wallet Transaction
                </p>
              ) : null}
            </div>

            <div className="grid gap-6 sm:grid-cols-12 items-center">
              <div className="sm:col-span-7 space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Service</span>
                  <span className="font-semibold text-[#0F172A] text-right">
                    {receipt.serviceName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Provider</span>
                  <span className="font-semibold text-[#0F172A] text-right">
                    {receipt.providerName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Area</span>
                  <span className="font-semibold text-[#0F172A] text-right">{receipt.area}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Amount Paid</span>
                  <span className="font-mono font-bold text-[#0F766E] tabular-nums">
                    {formatPkr(receipt.amountPkr)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Payment Mode</span>
                  <span className="font-semibold text-[#0F172A]">{receipt.method}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Transaction ID</span>
                  <span className="font-mono text-xs font-semibold text-[#0F172A]">
                    {receipt.receiptNumber}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Paid On</span>
                  <span className="font-mono text-xs text-slate-600 text-right">
                    {formatDateTime(receipt.paidAt)}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                <QRCodeSVG value={qrUrl} size={116} bgColor="#F8FAFC" fgColor="#0F172A" />
                <p className="mt-2.5 text-xs font-bold text-[#0F172A]">Track Booking</p>
                <p className="text-[11px] text-slate-500">Scan QR for public status</p>
                <button
                  type="button"
                  onClick={() => navigate(receipt.publicTrackPath)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline no-print"
                >
                  Open Tracker
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Printer className="h-4 w-4 text-[#0F766E]" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => navigate(receipt.publicTrackPath)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A]"
              >
                <ExternalLink className="h-4 w-4" />
                Public Tracking View
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </CustomerLayout>
  );
}
