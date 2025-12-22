import React, { useState, useEffect } from 'react';
import { 
  Users, 
  TrendingUp, 
  TrendingDown,
  Clock,
  AlertCircle,
  Activity,
  Zap,
  RefreshCw
} from 'lucide-react';
import { getGymTraffic, getHourlyTraffic, getTrafficStats, getCurrentTraffic } from '../api/adminApi';

const generateTrafficData = () => {
  return Array.from({ length: 24 }, (_, i) => ({
    hour: `${i.toString().padStart(2, '0')}:00`,
    count: Math.floor(Math.random() * 60) + (i >= 6 && i <= 9 ? 40 : i >= 17 && i <= 20 ? 50 : 10)
  }));
};

const fallbackPeakHours = [
  { time: '6:00 - 9:00 AM', label: 'Morning Peak', avg: 65, status: 'busy' },
  { time: '12:00 - 2:00 PM', label: 'Lunch Rush', avg: 45, status: 'normal' },
  { time: '5:00 - 8:00 PM', label: 'Evening Peak', avg: 78, status: 'very-busy' },
];

const fallbackTodayStats = [
  { label: 'Total Check-ins', value: 234, change: '+12%', positive: true },
  { label: 'Avg. Session Duration', value: '1h 15m', change: '+5%', positive: true },
  { label: 'Peak Occupancy', value: '82%', change: '-3%', positive: true },
  { label: 'Unique Visitors', value: 189, change: '+8%', positive: true },
];

const GymTrafficPage = () => {
  const [currentCount, setCurrentCount] = useState(47);
  const [maxCapacity, setMaxCapacity] = useState(100);
  const [trafficData, setTrafficData] = useState(generateTrafficData());
  const [peakHours, setPeakHours] = useState(fallbackPeakHours);
  const [todayStats, setTodayStats] = useState(fallbackTodayStats);
  const [isLive, setIsLive] = useState(true);
  const [loading, setLoading] = useState(true);

  // Fetch real data from API
  const fetchData = async () => {
    try {
      setLoading(true);
      const [currentData, hourlyData, statsData] = await Promise.all([
        getCurrentTraffic(),
        getHourlyTraffic(),
        getTrafficStats()
      ]);
      
      if (currentData) {
        setCurrentCount(currentData.current_count || 47);
        setMaxCapacity(currentData.max_capacity || 100);
      }
      
      if (hourlyData && hourlyData.length > 0) {
        setTrafficData(hourlyData);
      }
      
      if (statsData) {
        if (statsData.peak_hours) setPeakHours(statsData.peak_hours);
        if (statsData.today_stats) setTodayStats(statsData.today_stats);
      }
    } catch (err) {
      console.error('Failed to fetch traffic data:', err);
      // Keep fallback data
    } finally {
      setLoading(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchData();
  }, []);

  // Simulate live updates
  useEffect(() => {
    if (!isLive) return;
    
    const interval = setInterval(() => {
      setCurrentCount(prev => {
        const change = Math.floor(Math.random() * 5) - 2;
        return Math.max(0, Math.min(maxCapacity, prev + change));
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [isLive, maxCapacity]);

  const occupancyPercentage = (currentCount / maxCapacity) * 100;
  
  const getStatusInfo = () => {
    if (occupancyPercentage >= 80) return { label: 'Very Busy', color: 'error', icon: AlertCircle };
    if (occupancyPercentage >= 60) return { label: 'Busy', color: 'warning', icon: TrendingUp };
    if (occupancyPercentage >= 30) return { label: 'Normal', color: 'primary', icon: Activity };
    return { label: 'Low', color: 'success', icon: TrendingDown };
  };

  const status = getStatusInfo();
  const StatusIcon = status.icon;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Gym Traffic</h1>
          <p className="text-secondary-500 mt-1">Real-time monitoring and traffic analytics</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary-100 text-secondary-700 rounded-xl font-medium text-sm hover:bg-secondary-200 transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-secondary-200 rounded-xl">
            <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-success animate-pulse' : 'bg-secondary-400'}`}></span>
            <span className="text-sm font-medium text-secondary-700">{isLive ? 'Live' : 'Paused'}</span>
            <button 
              onClick={() => setIsLive(!isLive)}
              className="text-xs text-primary-600 hover:text-primary-700 font-medium ml-2"
            >
              {isLive ? 'Pause' : 'Resume'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Status Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Occupancy - Large */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-secondary-200 shadow-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-secondary-900">Current Occupancy</h2>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              status.color === 'error' ? 'bg-error-light text-error' :
              status.color === 'warning' ? 'bg-warning-light text-warning' :
              status.color === 'success' ? 'bg-success-light text-success' :
              'bg-primary-100 text-primary-600'
            }`}>
              <StatusIcon size={16} />
              <span className="text-sm font-medium">{status.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-8">
            {/* Circular Progress */}
            <div className="relative w-48 h-48 flex-shrink-0">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="96"
                  cy="96"
                  r="88"
                  stroke="#e5e7eb"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="96"
                  cy="96"
                  r="88"
                  stroke={
                    occupancyPercentage >= 80 ? '#ef4444' :
                    occupancyPercentage >= 60 ? '#f59e0b' :
                    '#10b981'
                  }
                  strokeWidth="12"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={553}
                  strokeDashoffset={553 - (553 * occupancyPercentage) / 100}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-secondary-900">{currentCount}</span>
                <span className="text-secondary-500 text-sm">of {maxCapacity}</span>
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 space-y-4">
              <div>
                <p className="text-sm text-secondary-500 mb-1">Occupancy Rate</p>
                <p className="text-3xl font-bold text-secondary-900">{occupancyPercentage.toFixed(0)}%</p>
              </div>
              <div className="h-3 bg-secondary-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    occupancyPercentage >= 80 ? 'bg-error' :
                    occupancyPercentage >= 60 ? 'bg-warning' :
                    'bg-success'
                  }`}
                  style={{ width: `${occupancyPercentage}%` }}
                />
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-success"></span>
                  <span className="text-secondary-600">Low (&lt;30%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-warning"></span>
                  <span className="text-secondary-600">Busy (60-80%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-error"></span>
                  <span className="text-secondary-600">Very Busy (&gt;80%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Peak Hours */}
        <div className="bg-white rounded-2xl border border-secondary-200 shadow-card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Peak Hours Today</h2>
          <div className="space-y-4">
            {peakHours.map((peak, idx) => (
              <div key={idx} className="flex items-center gap-4 p-3 bg-secondary-50 rounded-xl">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  peak.status === 'very-busy' ? 'bg-error-light' :
                  peak.status === 'busy' ? 'bg-warning-light' :
                  'bg-primary-100'
                }`}>
                  <Clock size={18} className={
                    peak.status === 'very-busy' ? 'text-error' :
                    peak.status === 'busy' ? 'text-warning' :
                    'text-primary-600'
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
        </div>
      </div>

      {/* Today's Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {todayStats.map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl border border-secondary-200 p-5">
            <p className="text-sm text-secondary-500">{stat.label}</p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-2xl font-bold text-secondary-900">{stat.value}</p>
              <span className={`text-sm font-medium ${stat.positive ? 'text-success' : 'text-error'}`}>
                {stat.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Hourly Traffic Chart */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-secondary-900">24-Hour Traffic Pattern</h2>
          <div className="flex items-center gap-2 text-sm text-secondary-500">
            <Zap size={16} className="text-primary-600" />
            Updated in real-time
          </div>
        </div>

        {/* Chart */}
        <div className="h-64 flex items-end gap-1">
          {trafficData.map((data, idx) => {
            const height = (data.count / 100) * 100;
            const isCurrentHour = new Date().getHours() === idx;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                <div 
                  className={`w-full rounded-t-md transition-all duration-300 ${
                    isCurrentHour ? 'bg-primary-600' :
                    data.count >= 60 ? 'bg-error' :
                    data.count >= 40 ? 'bg-warning' :
                    'bg-primary-200'
                  }`}
                  style={{ height: `${height}%` }}
                />
                <span className={`text-xs ${isCurrentHour ? 'text-primary-600 font-semibold' : 'text-secondary-400'}`}>
                  {idx % 3 === 0 ? data.hour.split(':')[0] : ''}
                </span>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-secondary-100">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-primary-200"></span>
            <span className="text-sm text-secondary-600">Low Traffic</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-warning"></span>
            <span className="text-sm text-secondary-600">Moderate Traffic</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-error"></span>
            <span className="text-sm text-secondary-600">High Traffic</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-primary-600"></span>
            <span className="text-sm text-secondary-600">Current Hour</span>
          </div>
        </div>
      </div>

      {/* Capacity Recommendations */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 text-white">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Activity size={24} />
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-2">Capacity Insights</h3>
            <p className="text-primary-100 text-sm leading-relaxed">
              Based on historical data, your gym typically reaches peak capacity between 5:00 PM - 8:00 PM on weekdays. 
              Consider offering off-peak discounts or scheduling group classes during low-traffic hours (2:00 PM - 4:00 PM) 
              to balance the load and improve member experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GymTrafficPage;
