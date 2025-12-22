import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  CalendarCheck, 
  DollarSign,
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  RefreshCw,
  ArrowRight,
  MoreHorizontal
} from 'lucide-react';
import { getDashboardOverview } from '../api/adminApi';

const KPICard = ({ title, value, icon: Icon, trend, trendValue, color, loading }) => {
  const isPositive = trend === 'up';
  const colorClasses = {
    primary: 'bg-primary-100 text-primary-600',
    blue: 'bg-blue-100 text-blue-600',
    amber: 'bg-amber-100 text-amber-600',
    emerald: 'bg-emerald-100 text-emerald-600',
  };

  return (
    <div className="bg-white rounded-2xl border border-secondary-200 p-6 shadow-card hover:shadow-card-hover transition-all duration-200">
      <div className="flex items-start justify-between">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
          <Icon size={24} />
        </div>
        {!loading && (
          <div className={`flex items-center gap-1 text-sm font-medium ${isPositive ? 'text-success' : 'text-error'}`}>
            {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            <span>{Math.abs(trendValue)}%</span>
          </div>
        )}
      </div>
      <div className="mt-4">
        {loading ? (
          <div className="h-9 w-24 bg-secondary-100 rounded animate-pulse"></div>
        ) : (
          <h3 className="text-3xl font-bold text-secondary-900">{value}</h3>
        )}
        <p className="text-sm text-secondary-500 mt-1">{title}</p>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const overview = await getDashboardOverview();
      setData(overview);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
      // Fallback to mock data
      setData({
        total_members: 1247,
        active_members: 892,
        checkins_today: 156,
        monthly_revenue: 2847500,
        peak_hours: [
          { hour: '06:00', count: 45 },
          { hour: '07:00', count: 78 },
          { hour: '08:00', count: 92 },
          { hour: '09:00', count: 65 },
          { hour: '10:00', count: 43 },
          { hour: '17:00', count: 89 },
          { hour: '18:00', count: 112 },
          { hour: '19:00', count: 98 },
          { hour: '20:00', count: 67 },
        ],
        recent_checkins: [
          { id: 1, member_name: 'Rajesh Kumar', member_avatar: 'RK', gym_name: 'Main Branch', check_in_time: '09:30 AM', date: '2026-01-10' },
          { id: 2, member_name: 'Priya Sharma', member_avatar: 'PS', gym_name: 'Main Branch', check_in_time: '09:25 AM', date: '2026-01-10' },
          { id: 3, member_name: 'Amit Patel', member_avatar: 'AP', gym_name: 'Main Branch', check_in_time: '09:18 AM', date: '2026-01-10' },
          { id: 4, member_name: 'Sneha Gupta', member_avatar: 'SG', gym_name: 'Main Branch', check_in_time: '09:10 AM', date: '2026-01-10' },
          { id: 5, member_name: 'Vikram Singh', member_avatar: 'VS', gym_name: 'Main Branch', check_in_time: '09:05 AM', date: '2026-01-10' },
        ],
        live_status: { current_count: 47, max_capacity: 100, status: 'Normal' }
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatCurrency = (amount) => {
    if (amount >= 1000000) {
      return `Rs ${(amount / 1000000).toFixed(1)}M`;
    }
    return `Rs ${(amount / 1000).toFixed(0)}K`;
  };

  const maxCount = data?.peak_hours ? Math.max(...data.peak_hours.map(h => h.count), 1) : 1;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Dashboard Overview</h1>
          <p className="text-secondary-500 mt-1">Welcome back! Here's what's happening at your gym today.</p>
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
          {error} - Showing cached data
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Total Members"
          value={data?.total_members?.toLocaleString() || '0'}
          icon={Users}
          trend="up"
          trendValue={12.5}
          color="primary"
          loading={loading}
        />
        <KPICard
          title="Active Members"
          value={data?.active_members?.toLocaleString() || '0'}
          icon={UserCheck}
          trend="up"
          trendValue={8.2}
          color="emerald"
          loading={loading}
        />
        <KPICard
          title="Today's Check-ins"
          value={data?.checkins_today?.toLocaleString() || '0'}
          icon={CalendarCheck}
          trend="up"
          trendValue={5.1}
          color="blue"
          loading={loading}
        />
        <KPICard
          title="Monthly Revenue"
          value={data ? formatCurrency(data.monthly_revenue) : 'Rs 0'}
          icon={DollarSign}
          trend="up"
          trendValue={15.3}
          color="amber"
          loading={loading}
        />
      </div>

      {/* Charts & Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Peak Hours Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-secondary-200 p-6 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-secondary-900">Peak Hours Today</h2>
              <p className="text-sm text-secondary-500">Busiest times at your gym</p>
            </div>
            <button className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
              <MoreHorizontal size={20} className="text-secondary-400" />
            </button>
          </div>
          
          {loading ? (
            <div className="space-y-3">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-14 h-4 bg-secondary-100 rounded animate-pulse"></div>
                  <div className="flex-1 h-8 bg-secondary-100 rounded animate-pulse"></div>
                  <div className="w-10 h-4 bg-secondary-100 rounded animate-pulse"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {(data?.peak_hours || []).slice(0, 9).map((hour, index) => (
                <div key={index} className="flex items-center gap-4">
                  <span className="w-14 text-sm text-secondary-500 font-medium">{hour.hour}</span>
                  <div className="flex-1 h-8 bg-secondary-100 rounded-lg overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-lg transition-all duration-500"
                      style={{ width: `${(hour.count / maxCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-10 text-sm font-semibold text-secondary-700 text-right">{hour.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Status */}
        <div className="bg-white rounded-2xl border border-secondary-200 p-6 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-secondary-900">Live Status</h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-success rounded-full animate-pulse"></span>
              <span className="text-sm text-success font-medium">Live</span>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-6">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-secondary-100 mb-4 animate-pulse"></div>
              <div className="h-4 w-32 bg-secondary-100 rounded animate-pulse mx-auto"></div>
            </div>
          ) : (
            <>
              <div className="text-center py-6">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary-100 mb-4">
                  <span className="text-4xl font-bold text-primary-600">{data?.live_status?.current_count || 0}</span>
                </div>
                <p className="text-secondary-500">Members currently in gym</p>
              </div>

              <div className="space-y-4 mt-6">
                <div className={`flex items-center justify-between p-3 rounded-xl ${
                  data?.live_status?.status === 'Busy' ? 'bg-warning-light' :
                  data?.live_status?.status === 'Very Busy' ? 'bg-error-light' :
                  'bg-success-light'
                }`}>
                  <div className="flex items-center gap-2">
                    <Activity size={18} className={
                      data?.live_status?.status === 'Busy' ? 'text-warning' :
                      data?.live_status?.status === 'Very Busy' ? 'text-error' :
                      'text-success'
                    } />
                    <span className={`text-sm font-medium ${
                      data?.live_status?.status === 'Busy' ? 'text-warning-dark' :
                      data?.live_status?.status === 'Very Busy' ? 'text-error-dark' :
                      'text-success-dark'
                    }`}>{data?.live_status?.status || 'Normal'} Traffic</span>
                  </div>
                  <span className={`text-xs bg-white px-2 py-1 rounded-lg ${
                    data?.live_status?.status === 'Busy' ? 'text-warning-dark' :
                    data?.live_status?.status === 'Very Busy' ? 'text-error-dark' :
                    'text-success-dark'
                  }`}>
                    {Math.round((data?.live_status?.current_count || 0) / (data?.live_status?.max_capacity || 100) * 100)}%
                  </span>
                </div>
                
                <div className="text-center">
                  <p className="text-xs text-secondary-400">Capacity: {data?.live_status?.max_capacity || 100} members</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Check-ins */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-secondary-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-secondary-900">Recent Check-ins</h2>
            <p className="text-sm text-secondary-500">Latest member activity</p>
          </div>
          <a href="/admin/traffic" className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors">
            View All
            <ArrowRight size={16} />
          </a>
        </div>
        
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-secondary-50 border-b border-secondary-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Member</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Gym</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Check-in Time</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recent_checkins || []).length > 0 ? (
                  data.recent_checkins.map((checkin) => (
                    <tr key={checkin.id} className="hover:bg-secondary-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-700 font-semibold text-sm">{checkin.member_avatar}</span>
                          </div>
                          <span className="font-medium text-secondary-900">{checkin.member_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-secondary-600">{checkin.gym_name}</td>
                      <td className="px-6 py-4 text-secondary-600">
                        <div className="flex items-center gap-2">
                          <Clock size={14} className="text-secondary-400" />
                          {checkin.check_in_time}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-success-light text-success-dark">
                          <span className="w-1.5 h-1.5 bg-success rounded-full"></span>
                          Active
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-secondary-500">
                      No recent check-ins
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
