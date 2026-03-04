import React, { useState, useEffect } from 'react';
import {
  Check,
  Star,
  Users,
  Plus,
  Edit,
  TrendingUp,
  Calendar,
  DollarSign,
  MoreHorizontal,
  RefreshCw,
  X,
  Search
} from 'lucide-react';
import { getSubscriptionPlans, getSubscriptions, getSubscriptionStats, assignSubscription, getMembers } from '../api/adminApi';

const fallbackPlans = [
  {
    id: 1,
    name: 'Basic',
    price: 1500,
    duration: 'month',
    color: 'secondary',
    features: [
      'Access to gym equipment',
      'Locker room access',
      'Basic fitness assessment',
      'Operating hours: 6AM - 10PM'
    ],
    active_users: 342,
    revenue: 513000,
    popular: false
  },
  {
    id: 2,
    name: 'Premium',
    price: 3500,
    duration: 'month',
    color: 'primary',
    features: [
      'All Basic features',
      'Personal trainer (2 sessions/week)',
      'Group classes access',
      'Nutrition consultation',
      '24/7 gym access',
      'Sauna & steam room'
    ],
    active_users: 456,
    revenue: 1596000,
    popular: true
  },
  {
    id: 3,
    name: 'Quarterly',
    price: 9000,
    duration: 'quarter',
    color: 'amber',
    features: [
      'All Premium features',
      '10% discount on monthly rate',
      'Priority booking for classes',
      'Guest passes (2/month)'
    ],
    active_users: 189,
    revenue: 1701000,
    popular: false
  },
  {
    id: 4,
    name: 'Yearly',
    price: 30000,
    duration: 'year',
    color: 'purple',
    features: [
      'All Premium features',
      '30% discount on monthly rate',
      'Unlimited guest passes',
      'Free merchandise',
      'Priority support',
      'Annual health checkup'
    ],
    active_users: 124,
    revenue: 3720000,
    popular: false
  }
];

const fallbackRecentSubscriptions = [
  { id: 1, member: 'Rajesh Kumar', plan: 'Premium', date: '2024-05-20', amount: 3500, status: 'Active' },
  { id: 2, member: 'Priya Sharma', plan: 'Basic', date: '2024-05-19', amount: 1500, status: 'Active' },
  { id: 3, member: 'Amit Patel', plan: 'Yearly', date: '2024-05-18', amount: 30000, status: 'Active' },
  { id: 4, member: 'Sneha Gupta', plan: 'Quarterly', date: '2024-05-17', amount: 9000, status: 'Active' },
  { id: 5, member: 'Vikram Singh', plan: 'Premium', date: '2024-05-16', amount: 3500, status: 'Expiring Soon' },
];

const SubscriptionsPage = () => {
  const [plans, setPlans] = useState([]);
  const [recentSubscriptions, setRecentSubscriptions] = useState([]);
  const [stats, setStats] = useState({ total_subscribers: 0, monthly_revenue: 0, growth_rate: 0, expiring_soon: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('plans');

  // Assign subscription modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignPlan, setAssignPlan] = useState(null); // plan selected for assignment
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [plansData, subscriptionsData, statsData] = await Promise.all([
        getSubscriptionPlans(),
        getSubscriptions(),
        getSubscriptionStats()
      ]);
      setPlans(plansData || fallbackPlans);
      setRecentSubscriptions(subscriptionsData || fallbackRecentSubscriptions);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err);
      setPlans(fallbackPlans);
      setRecentSubscriptions(fallbackRecentSubscriptions);
      setStats({ total_subscribers: 1111, monthly_revenue: 7500000, growth_rate: 12.5, expiring_soon: 47 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAssignModal = (plan) => {
    setAssignPlan(plan);
    setMemberSearch('');
    setMemberResults([]);
    setSelectedMember(null);
    setAssignError('');
    setAssignSuccess('');
    setShowAssignModal(true);
  };

  const searchMembers = async (query) => {
    setMemberSearch(query);
    if (query.length < 2) { setMemberResults([]); return; }
    try {
      const data = await getMembers({ search: query, limit: 8 });
      setMemberResults(data?.members ?? []);
    } catch { setMemberResults([]); }
  };

  const handleAssign = async () => {
    if (!selectedMember) { setAssignError('Please select a member.'); return; }
    setAssignLoading(true);
    setAssignError('');
    setAssignSuccess('');
    try {
      const res = await assignSubscription({ user_id: selectedMember.id, plan_name: assignPlan.name });
      setAssignSuccess(res.message || 'Subscription assigned!');
      setTimeout(() => { setShowAssignModal(false); fetchData(); }, 1500);
    } catch (err) {
      setAssignError(err.response?.data?.detail || 'Failed to assign subscription.');
    } finally {
      setAssignLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-NP', {
      style: 'currency',
      currency: 'NPR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getPlanColorClass = (color, type) => {
    const colors = {
      primary: {
        bg: 'bg-primary-50',
        border: 'border-primary-200',
        badge: 'bg-primary-600',
        text: 'text-primary-600',
        icon: 'text-primary-500',
        button: 'bg-primary-600 hover:bg-primary-700',
        ring: 'ring-primary-600'
      },
      secondary: {
        bg: 'bg-secondary-50',
        border: 'border-secondary-200',
        badge: 'bg-secondary-600',
        text: 'text-secondary-600',
        icon: 'text-secondary-500',
        button: 'bg-secondary-600 hover:bg-secondary-700',
        ring: 'ring-secondary-600'
      },
      amber: {
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        badge: 'bg-amber-600',
        text: 'text-amber-600',
        icon: 'text-amber-500',
        button: 'bg-amber-600 hover:bg-amber-700',
        ring: 'ring-amber-600'
      },
      purple: {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        badge: 'bg-purple-600',
        text: 'text-purple-600',
        icon: 'text-purple-500',
        button: 'bg-purple-600 hover:bg-purple-700',
        ring: 'ring-purple-600'
      }
    };
    return colors[color][type];
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Subscriptions</h1>
          <p className="text-secondary-500 mt-1">Manage membership plans and subscriptions</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary-100 text-secondary-700 rounded-xl font-medium text-sm hover:bg-secondary-200 transition-colors"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            onClick={() => openAssignModal(plans[1] || { name: 'Premium' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Plus size={18} />
            Assign Plan
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
              <Users size={20} className="text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Total Subscribers</p>
              <p className="text-xl font-bold text-secondary-900">{stats.total_subscribers?.toLocaleString() || '0'}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-success-light rounded-xl flex items-center justify-center">
              <DollarSign size={20} className="text-success" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Monthly Revenue</p>
              <p className="text-xl font-bold text-secondary-900">Rs {(stats.monthly_revenue / 1000000).toFixed(1)}M</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <TrendingUp size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Growth Rate</p>
              <p className="text-xl font-bold text-success">+{stats.growth_rate?.toFixed(1) || '0'}%</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-error-light rounded-xl flex items-center justify-center">
              <Calendar size={20} className="text-error" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Expiring Soon</p>
              <p className="text-xl font-bold text-error">{stats.expiring_soon || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card">
        <div className="border-b border-secondary-200 px-6">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveTab('plans')}
              className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'plans' 
                  ? 'border-primary-600 text-primary-600' 
                  : 'border-transparent text-secondary-500 hover:text-secondary-700'
              }`}
            >
              Subscription Plans
            </button>
            <button
              onClick={() => setActiveTab('recent')}
              className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'recent' 
                  ? 'border-primary-600 text-primary-600' 
                  : 'border-transparent text-secondary-500 hover:text-secondary-700'
              }`}
            >
              Recent Subscriptions
            </button>
          </div>
        </div>

        {/* Plans Tab */}
        {activeTab === 'plans' && (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {plans.map((plan) => (
                <div 
                  key={plan.id} 
                  className={`relative bg-white rounded-2xl border-2 ${
                    plan.popular ? `${getPlanColorClass(plan.color, 'border')} ring-2 ${getPlanColorClass(plan.color, 'ring')}` : 'border-secondary-200'
                  } p-6 transition-all hover:shadow-lg`}
                >
                  {plan.popular && (
                    <div className={`absolute -top-3 left-1/2 -translate-x-1/2 ${getPlanColorClass(plan.color, 'badge')} text-white text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1`}>
                      <Star size={12} fill="currentColor" />
                      Most Popular
                    </div>
                  )}

                  <div className="text-center mb-6">
                    <h3 className={`text-lg font-bold ${getPlanColorClass(plan.color, 'text')}`}>{plan.name}</h3>
                    <div className="mt-4">
                      <span className="text-3xl font-bold text-secondary-900">Rs {plan.price.toLocaleString()}</span>
                      <span className="text-secondary-500">/{plan.duration}</span>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-secondary-600">
                        <Check size={16} className={`${getPlanColorClass(plan.color, 'icon')} flex-shrink-0 mt-0.5`} />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <div className={`${getPlanColorClass(plan.color, 'bg')} rounded-xl p-4 mb-4`}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-secondary-600">Active Users</span>
                      <span className="font-semibold text-secondary-900">{plan.active_users}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary-600">Revenue</span>
                      <span className="font-semibold text-secondary-900">Rs {(plan.revenue / 1000).toFixed(0)}K</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openAssignModal(plan)}
                      className={`flex-1 py-2.5 rounded-xl text-white text-sm font-medium transition-colors ${getPlanColorClass(plan.color, 'button')}`}
                    >
                      <Plus size={14} className="inline-block mr-1" />
                      Assign
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Subscriptions Tab */}
        {activeTab === 'recent' && (
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-secondary-200">
                    <th className="pb-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Member</th>
                    <th className="pb-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Plan</th>
                    <th className="pb-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Date</th>
                    <th className="pb-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Amount</th>
                    <th className="pb-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Status</th>
                    <th className="pb-4 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSubscriptions.map((sub) => (
                    <tr key={sub.id} className="border-b border-secondary-100 last:border-b-0 hover:bg-secondary-50">
                      <td className="py-4 font-medium text-secondary-900">{sub.member}</td>
                      <td className="py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                          sub.plan === 'Premium' ? 'bg-primary-100 text-primary-700' :
                          sub.plan === 'Yearly' ? 'bg-purple-100 text-purple-700' :
                          sub.plan === 'Quarterly' ? 'bg-amber-100 text-amber-700' :
                          'bg-secondary-100 text-secondary-600'
                        }`}>
                          {sub.plan}
                        </span>
                      </td>
                      <td className="py-4 text-sm text-secondary-600">
                        {new Date(sub.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="py-4 font-medium text-secondary-900">Rs {sub.amount.toLocaleString()}</td>
                      <td className="py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                          sub.status === 'Active' ? 'bg-success-light text-success-dark' : 'bg-warning-light text-warning-dark'
                        }`}>
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <button className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
                          <MoreHorizontal size={18} className="text-secondary-500" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ---- Assign Subscription Modal ---- */}
      {showAssignModal && assignPlan && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-secondary-200">
              <div>
                <h2 className="text-lg font-semibold text-secondary-900">Assign {assignPlan.name} Plan</h2>
                <p className="text-sm text-secondary-500 mt-0.5">Rs {assignPlan.price?.toLocaleString()} / {assignPlan.duration}</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
                <X size={20} className="text-secondary-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Member Search */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-1">Search Member</label>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => searchMembers(e.target.value)}
                    placeholder="Type name or email..."
                    className="w-full pl-9 pr-4 py-2.5 border border-secondary-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                {memberResults.length > 0 && !selectedMember && (
                  <div className="mt-1 border border-secondary-200 rounded-lg overflow-hidden shadow-md">
                    {memberResults.map(m => (
                      <button
                        key={m.id}
                        onClick={() => { setSelectedMember(m); setMemberSearch(m.name); setMemberResults([]); }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary-50 text-left border-b border-secondary-100 last:border-b-0"
                      >
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-bold text-xs flex-shrink-0">
                          {m.avatar || m.name?.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-secondary-900">{m.name}</p>
                          <p className="text-xs text-secondary-500">{m.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedMember && (
                <div className="flex items-center gap-3 p-3 bg-primary-50 rounded-lg border border-primary-200">
                  <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                    {selectedMember.avatar || selectedMember.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-secondary-900">{selectedMember.name}</p>
                    <p className="text-xs text-secondary-500">{selectedMember.email}</p>
                  </div>
                  <button onClick={() => { setSelectedMember(null); setMemberSearch(''); }} className="text-secondary-400 hover:text-secondary-600">
                    <X size={16} />
                  </button>
                </div>
              )}

              {assignError && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{assignError}</p>}
              {assignSuccess && <p className="text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">{assignSuccess}</p>}
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button
                onClick={() => setShowAssignModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-secondary-200 text-secondary-700 font-medium text-sm hover:bg-secondary-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={assignLoading || !selectedMember}
                className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white font-medium text-sm hover:bg-primary-700 disabled:opacity-50"
              >
                {assignLoading ? 'Assigning...' : `Assign ${assignPlan.name}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionsPage;
