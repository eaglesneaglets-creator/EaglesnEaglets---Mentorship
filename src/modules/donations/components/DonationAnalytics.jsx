/**
 * DonationAnalytics
 *
 * Admin donation analytics — matches the Eagles & Eaglets admin dashboard theme:
 * slate background, colored stat cards, recharts area chart, recent donations table.
 * Real data from the backend — no dummy data.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '@shared/components/ui/toast-utils';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { downloadCSV, fetchAllPages } from '@utils/csv';
import { useAdminDonations, useAdminDonationStats, useCampaigns } from '../hooks/useDonations';
import donationService from '../services/donation-service';
import CreateCampaignModal from './CreateCampaignModal';

import Icon from '@shared/components/ui/Icon';

// ── Custom chart tooltip ───────────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 text-white text-xs py-2 px-3 rounded-xl shadow-xl">
      <p className="font-semibold text-slate-300 mb-0.5">{label}</p>
      <p className="font-bold">GHS {payload[0].value?.toLocaleString()}</p>
    </div>
  );
};

// ── Stat card (matches admin dashboard palette) ────────────────────────────

const CARD_STYLES = [
  { bg: 'bg-gradient-to-br from-blue-500 to-blue-600', icon: 'payments' },
  { bg: 'bg-gradient-to-br from-emerald-500 to-emerald-600', icon: 'calendar_month' },
  { bg: 'bg-gradient-to-br from-orange-400 to-orange-500', icon: 'group' },
];

function StatCard({ label, value, styleIdx }) {
  const s = CARD_STYLES[styleIdx % CARD_STYLES.length];
  return (
    <motion.div
      whileHover={{ y: -2, shadow: 'lg' }}
      transition={{ duration: 0.2 }}
      className={`${s.bg} rounded-2xl p-5 text-white relative overflow-hidden`}
    >
      {/* Background blob */}
      <div className="absolute right-0 top-0 w-24 h-24 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/4" />
      <div className="relative z-10">
        <div className="w-10 h-10 mb-3 rounded-xl bg-white/20 flex items-center justify-center">
          <Icon name={s.icon} className='text-white text-xl' />
        </div>
        <p className="text-white/70 text-xs font-medium mb-1">{label}</p>
        <p className="text-2xl font-black">{value}</p>
      </div>
    </motion.div>
  );
}

// ── Status/frequency badges ───────────────────────────────────────────────

const STATUS_BADGE = {
  success: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  failed: 'bg-red-100 text-red-600',
};

const FREQ_BADGE = {
  once: 'bg-orange-100 text-orange-700',
  monthly: 'bg-blue-100 text-blue-700',
  weekly: 'bg-purple-100 text-purple-700',
  annually: 'bg-teal-100 text-teal-700',
};

const DATE_RANGES = [
  { label: 'All time', value: '' },
  { label: 'Last 7 days', value: '7' },
  { label: 'Last 30 days', value: '30' },
  { label: 'Last 3 months', value: '90' },
  { label: 'Last year', value: '365' },
];

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Paid', value: 'success' },
  { label: 'Pending', value: 'pending' },
  { label: 'Failed', value: 'failed' },
];

const NO_FILTERS = { days: '', min_amount: '', status: '' };

async function exportDonations(filters) {
  const donations = await fetchAllPages(async (page) => {
    const response = await donationService.getAdminDonations({ ...filters, page, page_size: 100 });
    return { rows: response.data, totalPages: response.meta.pagination.total_pages };
  });
  downloadCSV(
    'donations',
    ['Donor', 'Campaign', 'Amount (GHS)', 'Phone', 'Frequency', 'Status', 'Date'],
    donations.map((d) => [
      d.donor_name || 'Anonymous',
      d.campaign_title,
      Number(d.amount),
      d.phone_number,
      d.frequency,
      d.status,
      d.created_at.slice(0, 10),
    ])
  );
}

function periodLabel(period) {
  const [year, month] = period.split('-');
  if (!month) return year;
  return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-GH', { month: 'short' });
}

// ═══════════════════════════════════════════════════════════════════════════════

export default function DonationAnalytics() {
  const { data, isLoading, isError, refetch } = useAdminDonationStats();
  const { data: campaignsData, refetch: refetchCampaigns } = useCampaigns();
  const stats = data?.data;
  const campaigns = campaignsData?.data ?? [];

  const [chartPeriod, setChartPeriod] = useState('monthly');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const {
    data: donationsData,
    isError: donationsFailed,
    isLoading: donationsLoading,
  } = useAdminDonations({ ...filters, page });

  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
        <Icon name='error' className='text-red-300 text-3xl block' />
        <p className="text-red-600 text-sm font-medium">Unable to load donation analytics.</p>
        <button
          onClick={() => refetch()}
          className="text-xs text-red-500 underline hover:text-red-700"
        >
          Try again
        </button>
      </div>
    );
  }

  const donations = donationsData?.data ?? [];
  const pagination = donationsData?.meta?.pagination;
  const chartData = (stats.trend?.[chartPeriod] ?? []).map((point) => ({
    label: periodLabel(point.period),
    amount: Number(point.amount),
  }));

  async function handleExport() {
    setIsExporting(true);
    try {
      await exportDonations(filters);
    } catch {
      toast.error('Could not export the donations. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Header with Create Campaign CTA ─────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">Donation Management</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowCreateCampaign(true)}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/25 transition-all duration-200"
          >
            <Icon name='add' className='text-base' />
            New Campaign
          </motion.button>
        </div>
      </div>

      {/* ── Stat Cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Total Raised"
          value={`GHS ${Number(stats.total_raised ?? 0).toLocaleString()}`}
          styleIdx={0}
        />
        <StatCard
          label="Raised This Month"
          value={`GHS ${Number(stats.monthly_raised ?? 0).toLocaleString()}`}
          styleIdx={1}
        />
        <StatCard
          label="Donors"
          value={(stats.donor_count ?? 0).toLocaleString()}
          styleIdx={2}
        />
      </div>

      {/* ── Chart + Filters ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Area chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-black text-slate-900 text-sm">Donation Trends</h3>
              <p className="text-xs text-slate-400">{chartPeriod === 'monthly'
                  ? 'Raised in each of the last 6 months'
                  : 'Raised in each of the last 5 years'}</p>
            </div>
            <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
              {['monthly', 'yearly'].map((p) => (
                <button
                  key={p}
                  onClick={() => setChartPeriod(p)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-md capitalize transition-all ${
                    chartPeriod === p
                      ? 'bg-white shadow text-slate-900'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="donGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#10b981"
                strokeWidth={2.5}
                fill="url(#donGrad)"
                dot={{ fill: '#10b981', r: 4, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: '#059669' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Filters for the donations table below */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h3 className="font-black text-slate-900 text-sm">Filter donations</h3>

          <div className="space-y-1">
            <label htmlFor="donation-days" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Date Range
            </label>
            <select
              id="donation-days"
              value={filters.days}
              onChange={(e) => changeFilter('days', e.target.value)}
              className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-emerald-500 transition-colors">
              {DATE_RANGES.map((range) => (
                <option key={range.label} value={range.value}>{range.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="donation-min" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Min Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                GHS
              </span>
              <input
                id="donation-min"
                type="number"
                min="0"
                value={filters.min_amount}
                onChange={(e) => changeFilter('min_amount', e.target.value)}
                placeholder="0"
                className="w-full border-2 border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Status
            </p>
            <div className="flex gap-2 flex-wrap">
              {STATUS_FILTERS.map((option) => (
                <button
                  key={option.label}
                  aria-pressed={filters.status === option.value}
                  onClick={() => changeFilter('status', option.value)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border-2 transition-all ${
                    filters.status === option.value
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                      : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => { setFilters(NO_FILTERS); setPage(1); }}
            className="w-full border-2 border-slate-200 hover:bg-slate-50 text-slate-600 font-bold py-2.5 rounded-xl text-sm transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* ── Active Campaigns summary ────────────────────────────────────── */}
      {campaigns.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-slate-900 text-sm">Active Campaigns</h3>
            <span className="text-xs text-slate-400">{campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {campaigns.map((c) => (
              <div key={c.id} className="bg-slate-50 rounded-xl p-4 space-y-2 hover:bg-slate-100 transition-colors">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-800 text-xs truncate pr-2">{c.title}</p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                  }`}>
                    {c.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${Math.min(c.progress_percent ?? 0, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>GHS {Number(c.current_amount ?? 0).toLocaleString()}</span>
                  <span>{(c.progress_percent ?? 0).toFixed(1)}% of GHS {Number(c.goal_amount).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Recent Donations table ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="font-black text-slate-900 text-sm">Donations</h3>
          <button
            onClick={handleExport}
            disabled={isExporting || !donations.length}
            className="disabled:opacity-40 flex items-center gap-1 text-emerald-600 text-xs font-bold hover:text-emerald-700 transition-colors"
          >
            <Icon name='download' className='text-sm' />
            {isExporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>

        {donationsLoading || donationsFailed ? (
          <p className="py-16 text-center text-slate-400 text-sm font-medium">
            {donationsFailed ? 'Unable to load the donations.' : 'Loading donations…'}
          </p>
        ) : donations.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Icon name='payments' className='text-slate-200 text-5xl block' />
            <p className="text-slate-400 text-sm font-medium">
              {Object.values(filters).some(Boolean)
                ? 'No donations match these filters.'
                : 'No donations yet. Create a campaign and share it to start receiving donations.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-50">
                  {['Donor', 'Campaign', 'Amount', 'Date', 'Frequency', 'Status'].map((h) => (
                    <th
                      key={h}
                      className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {donations.map((d, idx) => (
                  <motion.tr
                    key={d.id ?? idx}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="border-b border-slate-50 hover:bg-slate-50/80 transition-all duration-300 group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-[11px] font-black shrink-0 group-hover:scale-105 transition-transform duration-300">
                          {(d.donor_name || 'A').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 text-xs">
                            {d.donor_name || 'Anonymous'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">{d.campaign_title}</td>
                    <td className="px-6 py-4 font-black text-slate-900 text-sm">
                      GHS {Number(d.amount).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">
                      {new Date(d.created_at).toLocaleDateString('en-GH', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        FREQ_BADGE[d.frequency] ?? 'bg-slate-100 text-slate-600'
                      }`}>
                        {d.frequency === 'once' ? 'One-time' : d.frequency}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        STATUS_BADGE[d.status] ?? 'bg-slate-100 text-slate-600'
                      }`}>
                        {d.status}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Showing {donations.length} of {pagination?.count ?? 0} donations
          </span>
          <div className="flex items-center gap-2">
            {pagination?.total_pages > 1 && (
              <>
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  className="text-xs font-semibold text-primary hover:underline disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs text-slate-400">Page {page} of {pagination.total_pages}</span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= pagination.total_pages}
                  className="text-xs font-semibold text-primary hover:underline disabled:opacity-40"
                >
                  Next
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Create Campaign Modal ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showCreateCampaign && (
          <CreateCampaignModal
            onClose={() => setShowCreateCampaign(false)}
            onSuccess={() => {
              setShowCreateCampaign(false);
              refetchCampaigns();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
