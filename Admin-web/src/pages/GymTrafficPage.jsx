import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  Activity,
  Zap,
  RefreshCw
} from 'lucide-react';
import { getHourlyTraffic, getTrafficStats, getCurrentTraffic } from '../api/adminApi';

/** Derive top-3 peak windows from hourly data */
const computePeakHours = (hourlyData) => {
  if (!hourlyData || hourlyData.length === 0) return [];

  const windows = [
    { label: 'Morning Peak',  start: 5,  end: 10 },
    { label: 'Lunch Rush',    start: 11, end: 14 },
    { label: 'Evening Peak',  start: 16, end: 21 },
  ];

  const maxCount = Math.max(...hourlyData.map(d => d.count), 1);

  return windows.map(({ label, start, end }) => {
    const slice = hourlyData.filter((_, i) => i >= start && i <= end);
    const avg = slice.length
      ? Math.round(slice.reduce((s, d) => s + d.count, 0) / slice.length)
      : 0;
    const pct = Math.round((avg / maxCount) * 100);
    const startStr = start >= 12 ? `${start > 12 ? start - 12 : start}:00 PM` : `${start}:00 AM`;
    const endStr   = end   >= 12 ? `${end   > 12 ? end   - 12 : end  }:00 PM` : `${end}:00 AM`;
    const status   = pct >= 70 ? 'very-busy' : pct >= 45 ? 'busy' : 'normal';
    return { label, time: `${startStr} - ${endStr}`, avg: pct, status };
  });
};

const GymTrafficPage = () => {
  const [currentCount, setCurrentCount]   = useState(0);
  const [maxCapacity, setMaxCapacity]     = useState(100);
  const [trafficData, setTrafficData]     = useState([]);
  const [peakHours, setPeakHours]         = useState([]);
  const [todayStats, setTodayStats]       = useState(null);
  const [isLive, setIsLive]               = useState(true);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);

  const fetchCurrent = useCallback(async () => {
    try {
      const data = await getCurrentTraffic();
      if (data) {
        setCurrentCount(data.current_count ?? 0);
        setMaxCapacity(data.max_capacity ?? 100);
      }
    } catch {
      // silently ignore live-poll errors
    }
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      setError(null);

      const [currentData, hourlyData, statsData] = await Promise.all([
        getCurrentTraffic(),
        getHourlyTraffic(),
        getTrafficStats(),
      ]);

      if (currentData) {
        setCurrentCount(currentData.current_count ?? 0);
        setMaxCapacity(currentData.max_capacity ?? 100);
      }

      if (hourlyData && hourlyData.length > 0) {
        setTrafficData(hourlyData);
        setPeakHours(computePeakHours(hourlyData));
      }

      if (statsData) {
        setTodayStats(statsData);
      }
    } catch (err) {
      setError('Failed to load traffic data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Initial full load
  useEffect(() => { fetchAll(); }, []);

  // Live poll — only refreshes current count every 10s
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(fetchCurrent, 10000);
    return () => clearInterval(interval);
  }, [isLive, fetchCurrent]);

  const occupancyPercentage = maxCapacity > 0 ? (currentCount / maxCapacity) * 100 : 0;
  const maxBarCount = trafficData.length > 0 ? Math.max(...trafficData.map(d => d.count), 1) : 1;

  const getStatusInfo = () => {
    if (occupancyPercentage >= 80) return { label: 'Very Busy', color: 'error',   icon: AlertCircle  };
    if (occupancyPercentage >= 60) return { label: 'Busy',      color: 'warning',  icon: TrendingUp   };
    if (occupancyPercentage >= 30) return { label: 'Normal',    color: 'primary',  icon: Activity     };
    return                                { label: 'Low',       color: 'success',  icon: TrendingDown };
  };

  const status     = getStatusInfo();
  const StatusIcon = status.icon;

  const statCards = todayStats ? [
    {
      label:    'Total Check-ins',
      value:    todayStats.total_checkins ?? 0,
      change:   todayStats.checkins_change != null ? `${todayStats.checkins_change > 0 ? '+' : ''}${todayStats.checkins_change}%` : null,
      positive: (todayStats.checkins_change ?? 0) >= 0,
    },
    {
      label:    'Avg. Session Duration',
      value:    todayStats.avg_session_duration ?? '—',
      change:   null,
      positive: true,
    },
    {
      label:    'Peak Occupancy',
      value:    todayStats.peak_occupancy != null ? `${todayStats.peak_occupancy}%` : '—',
      change:   null,
      positive: true,
    },
    {
      label:    'Unique Visitors',
      value:    todayStats.unique_visitors ?? 0,
      change:   null,
      positive: true,
    },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Gym Traffic</h1>
          <p className="text-secondary-500 mt-1">Real-time monitoring and traffic analytics</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAll}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary-100 text-secondary-700 rounded-xl font-medium text-sm hover:bg-secondary-200 transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-secondary-200 rounded-xl">
            <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-success animate-pulse' : 'bg-secondary-400'}`} />
            <span className="text-sm font-medium text-secondary-700">{isLive ? 'Live' : 'Paused'}</span>
            <button
              onClick={() => setIsLive(v => !v)}
              className="text-xs text-primary-600 hover:text-primary-700 font-medium ml-2"
            >
              {isLive ? 'Pause' : 'Resume'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-error-light text-error px-4 py-3 rounded-xl text-sm">{error}</div>
      )}

      {/* Current Occupancy + Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-secondary-200 shadow-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-secondary-900">Current Occupancy</h2>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              status.color === 'error'   ? 'bg-error-light text-error' :
              status.color === 'warning' ? 'bg-warning-light text-warning' :
              status.color === 'success' ? 'bg-success-light text-success' :
              'bg-primary-100 text-primary-600'
            }`}>
              <StatusIcon size={16} />
              <span className="text-sm font-medium">{status.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-8">
            {/* SVG ring */}
            <div className="relative w-48 h-48 flex-shrink-0">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="96" cy="96" r="88" stroke="#e5e7eb" strokeWidth="12" fill="none" />
                <circle
                  cx="96" cy="96" r="88"
                  stroke={occupancyPercentage >= 80 ? '#ef4444' : occupancyPercentage >= 60 ? '#f59e0b' : '#10b981'}
                  strokeWidth="12" fill="none" strokeLinecap="round"
                  strokeDasharray={553}
                  strokeDashoffset={553 - (553 * Math.min(occupancyPercentage, 100)) / 100}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-secondary-900">{currentCount}</span>
                <span className="text-secondary-500 text-sm">of {maxCapacity}</span>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <p className="text-sm text-secondary-500 mb-1">Occupancy Rate</p>
                <p className="text-3xl font-bold text-secondary-900">{occupancyPercentage.toFixed(0)}%</p>
              </div>
              <div className="h-3 bg-secondary-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    occupancyPercentage >= 80 ? 'bg-error' :
                    occupancyPercentage >= 60 ? 'bg-warning' : 'bg-success'
                  }`}
                  style={{ width: `${Math.min(occupancyPercentage, 100)}%` }}
                />
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-success" />
                  <span className="text-secondary-600">Low (&lt;30%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-warning" />
                  <span className="text-secondary-600">Busy (60–80%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-error" />
                  <span className="text-secondary-600">Very Busy (&gt;80%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Peak Hours */}
        <div className="bg-white rounded-2xl border border-secondary-200 shadow-card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Peak Hours Today</h2>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-secondary-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : peakHours.length > 0 ? (
            <div className="space-y-4">
              {peakHours.map((peak, idx) => (
                <div key={idx} className="flex items-center gap-4 p-3 bg-secondary-50 rounded-xl">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    peak.status === 'very-busy' ? 'bg-error-light' :
                    peak.status === 'busy'      ? 'bg-warning-light' : 'bg-primary-100'
                  }`}>
                    <Clock size={18} className={
                      peak.status === 'very-busy' ? 'text-error' :
                      peak.status === 'busy'      ? 'text-warning' : 'text-primary-600'
                    } />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-secondary-900">{peak.label}</p>
                    <p className="text-xs text-secondary-500">{peak.time}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-secondary-900">{peak.avg}%</p>
                    <p className="text-xs text-secondary-500">Avg</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-secondary-400 text-center mt-8">No data yet for today.</p>
          )}
        </div>
      </div>

      {/* Today's Stats */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-24 bg-secondary-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : statCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-secondary-200 p-5">
              <p className="text-sm text-secondary-500">{stat.label}</p>
              <div className="flex items-end justify-between mt-2">
                <p className="text-2xl font-bold text-secondary-900">{stat.value}</p>
                {stat.change && (
                  <span className={`text-sm font-medium ${stat.positive ? 'text-success' : 'text-error'}`}>
                    {stat.change}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hourly Traffic Chart */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-secondary-900">24-Hour Traffic Pattern</h2>
          <div className="flex items-center gap-2 text-sm text-secondary-500">
            <Zap size={16} className="text-primary-600" />
            {isLive ? 'Live' : 'Paused'}
          </div>
        </div>

        {loading ? (
          <div className="h-64 bg-secondary-100 rounded-xl animate-pulse" />
        ) : trafficData.length > 0 ? (
          <>
            <div className="h-64 flex items-end gap-1">
              {trafficData.map((data, idx) => {
                const height   = Math.round((data.count / maxBarCount) * 100);
                const isCurrent = new Date().getHours() === idx;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-1 hidden group-hover:flex bg-secondary-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                      {data.hour}: {data.count} check-ins
                    </div>
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        isCurrent       ? 'bg-primary-600' :
                        data.count >= Math.round(maxBarCount * 0.7) ? 'bg-error' :
                        data.count >= Math.round(maxBarCount * 0.4) ? 'bg-warning' :
                        'bg-primary-200'
                      }`}
                      style={{ height: `${height}%` }}
                    />
                    <span className={`text-xs ${isCurrent ? 'text-primary-600 font-semibold' : 'text-secondary-400'}`}>
                      {idx % 3 === 0 ? data.hour.split(':')[0] : ''}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-secondary-100">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-primary-200" />
                <span className="text-sm text-secondary-600">Low Traffic</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-warning" />
                <span className="text-sm text-secondary-600">Moderate</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-error" />
                <span className="text-sm text-secondary-600">High Traffic</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-primary-600" />
                <span className="text-sm text-secondary-600">Current Hour</span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-secondary-400 text-center h-64 flex items-center justify-center">
            No check-ins recorded today.
          </p>
        )}
      </div>
    </div>
  );
};

export default GymTrafficPage;
