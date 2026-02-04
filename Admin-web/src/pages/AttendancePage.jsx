import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Users,
  TrendingUp,
  UserX,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { getAttendanceStats, getRecentCheckins } from '../api/adminApi';

const AttendancePage = () => {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsData, recentData] = await Promise.all([
        getAttendanceStats(),
        getRecentCheckins(15),
      ]);
      setStats(statsData);
      setRecent(recentData);
    } catch (err) {
      console.error('Failed to fetch attendance data:', err);
      setError('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const maxDaily = stats?.daily_data
    ? Math.max(...stats.daily_data.map((d) => d.total), 1)
    : 1;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Attendance Analytics</h1>
          <p className="text-secondary-500 mt-1">Track daily and monthly gym attendance</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-600 rounded-xl font-medium text-sm hover:bg-primary-100 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-warning-light border border-warning text-warning-dark px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            title: "Today's Check-ins",
            value: stats?.today_count ?? 0,
            icon: CalendarCheck,
            color: 'bg-blue-100 text-blue-600',
          },
          {
            title: 'Monthly Total',
            value: stats?.monthly_total ?? 0,
            icon: TrendingUp,
            color: 'bg-primary-100 text-primary-600',
          },
          {
            title: 'Active This Month',
            value: stats?.active_this_month ?? 0,
            icon: Users,
            color: 'bg-emerald-100 text-emerald-600',
          },
          {
            title: 'Inactive This Month',
            value: stats?.inactive_this_month ?? 0,
            icon: UserX,
            color: 'bg-red-100 text-red-600',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="bg-white rounded-2xl border border-secondary-200 p-6 shadow-card"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.color} mb-4`}>
              <card.icon size={24} />
            </div>
            {loading ? (
              <div className="h-9 w-20 bg-secondary-100 rounded animate-pulse" />
            ) : (
              <h3 className="text-3xl font-bold text-secondary-900">{card.value.toLocaleString()}</h3>
            )}
            <p className="text-sm text-secondary-500 mt-1">{card.title}</p>
          </div>
        ))}
      </div>

      {/* Bar Chart — Last 30 Days */}
      <div className="bg-white rounded-2xl border border-secondary-200 p-6 shadow-card">
        <h2 className="text-lg font-semibold text-secondary-900 mb-1">Daily Attendance — Last 30 Days</h2>
        <p className="text-sm text-secondary-500 mb-6">Check-ins per day</p>

        {loading ? (
          <div className="flex items-end gap-1 h-40">
            {Array.from({ length: 30 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 bg-secondary-100 rounded animate-pulse"
                style={{ height: `${20 + Math.random() * 80}%` }}
              />
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-end gap-1 h-40">
              {(stats?.daily_data || []).map((day, i) => {
                const pct = maxDaily > 0 ? (day.total / maxDaily) * 100 : 0;
                const isToday = i === (stats.daily_data.length - 1);
                return (
                  <div
                    key={day.date}
                    className="flex-1 flex flex-col items-center group relative"
                    style={{ height: '100%', justifyContent: 'flex-end' }}
                  >
                    <div
                      className={`w-full rounded-t transition-all duration-300 ${
                        isToday ? 'bg-primary-600' : 'bg-primary-300 group-hover:bg-primary-500'
                      }`}
                      style={{ height: `${Math.max(pct, 2)}%` }}
                    />
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center z-10">
                      <div className="bg-secondary-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                        {day.day}: {day.total}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* X-axis labels every 5 days */}
            <div className="flex mt-2">
              {(stats?.daily_data || []).map((day, i) => (
                <div key={day.date} className="flex-1 text-center">
                  {i % 5 === 0 && (
                    <span className="text-[10px] text-secondary-400">{day.day.split(' ')[0]}</span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Active vs Inactive pie-style summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-secondary-200 p-6 shadow-card">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Member Activity</h2>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-10 bg-secondary-100 rounded animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {[
                {
                  label: 'Active Members',
                  value: stats?.active_this_month ?? 0,
                  total: stats?.total_members ?? 1,
                  color: 'bg-emerald-500',
                },
                {
                  label: 'Inactive Members',
                  value: stats?.inactive_this_month ?? 0,
                  total: stats?.total_members ?? 1,
                  color: 'bg-red-400',
                },
              ].map((item) => {
                const pct = item.total > 0 ? Math.round((item.value / item.total) * 100) : 0;
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-secondary-700">{item.label}</span>
                      <span className="text-secondary-500">{item.value} ({pct}%)</span>
                    </div>
                    <div className="h-3 bg-secondary-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <p className="text-xs text-secondary-400 mt-2">
                Based on check-ins this month · {stats?.total_members ?? 0} total members
              </p>
            </div>
          )}
        </div>

        {/* Recent Check-ins */}
        <div className="bg-white rounded-2xl border border-secondary-200 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-secondary-200">
            <h2 className="text-lg font-semibold text-secondary-900">Recent Check-ins</h2>
          </div>
          <div className="divide-y divide-secondary-100 max-h-72 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto" />
              </div>
            ) : recent.length === 0 ? (
              <p className="px-6 py-8 text-center text-secondary-500 text-sm">No check-ins yet</p>
            ) : (
              recent.map((item) => (
                <div key={item.id} className="flex items-center gap-3 px-6 py-3">
                  <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-700 font-semibold text-sm">{item.member_avatar}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-secondary-900 truncate">{item.member_name}</p>
                    <p className="text-xs text-secondary-500">{item.gym_name} · {item.date}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-secondary-500">
                    <Clock size={12} />
                    {item.check_in_time}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
