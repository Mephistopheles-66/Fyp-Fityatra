import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Plus, 
  MoreHorizontal,
  Mail,
  Phone,
  Edit,
  Trash2,
  Eye,
  UserX,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { getMembers, getMemberStats, deleteMember, suspendMember } from '../api/adminApi';

const MembersPage = () => {
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, expired: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showActions, setShowActions] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [membersData, statsData] = await Promise.all([
        getMembers({ search: searchQuery, status: selectedFilter }),
        getMemberStats()
      ]);
      setMembers(membersData.members || []);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to fetch members:', err);
      // Fallback mock data
      setMembers([
        { id: 1, name: 'Rajesh Kumar', email: 'rajesh@email.com', phone: '+977 9841234567', plan: 'Premium', status: 'Active', attendance: 85, join_date: '2024-01-15', avatar: 'RK' },
        { id: 2, name: 'Priya Sharma', email: 'priya@email.com', phone: '+977 9851234567', plan: 'Basic', status: 'Active', attendance: 72, join_date: '2024-02-20', avatar: 'PS' },
        { id: 3, name: 'Amit Patel', email: 'amit@email.com', phone: '+977 9861234567', plan: 'Premium', status: 'Inactive', attendance: 45, join_date: '2023-11-10', avatar: 'AP' },
        { id: 4, name: 'Sneha Gupta', email: 'sneha@email.com', phone: '+977 9871234567', plan: 'Quarterly', status: 'Active', attendance: 92, join_date: '2024-03-05', avatar: 'SG' },
        { id: 5, name: 'Vikram Singh', email: 'vikram@email.com', phone: '+977 9881234567', plan: 'Premium', status: 'Active', attendance: 88, join_date: '2023-12-01', avatar: 'VS' },
      ]);
      setStats({ total: 1247, active: 892, inactive: 245, expired: 110 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchQuery, selectedFilter]);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this member?')) {
      try {
        await deleteMember(id);
        fetchData();
      } catch (err) {
        console.error('Failed to delete member:', err);
      }
    }
    setShowActions(null);
  };

  const handleSuspend = async (id) => {
    if (window.confirm('Are you sure you want to suspend this member?')) {
      try {
        await suspendMember(id);
        fetchData();
      } catch (err) {
        console.error('Failed to suspend member:', err);
      }
    }
    setShowActions(null);
  };

  const getStatusBadge = (status) => {
    const styles = {
      Active: 'bg-success-light text-success-dark',
      Inactive: 'bg-secondary-100 text-secondary-600',
      Expired: 'bg-error-light text-error-dark',
    };
    return styles[status] || styles.Inactive;
  };

  const getAttendanceColor = (percentage) => {
    if (percentage >= 80) return 'text-success';
    if (percentage >= 50) return 'text-warning';
    return 'text-error';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Members</h1>
          <p className="text-secondary-500 mt-1">Manage your gym members and their subscriptions</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary-100 text-secondary-700 rounded-xl font-medium text-sm hover:bg-secondary-200 transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm">
            <Plus size={18} />
            Add Member
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-secondary-200 p-4">
          <p className="text-sm text-secondary-500">Total Members</p>
          {loading ? (
            <div className="h-8 w-20 bg-secondary-100 rounded animate-pulse mt-1"></div>
          ) : (
            <p className="text-2xl font-bold text-secondary-900 mt-1">{stats.total.toLocaleString()}</p>
          )}
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-4">
          <p className="text-sm text-secondary-500">Active Members</p>
          {loading ? (
            <div className="h-8 w-20 bg-secondary-100 rounded animate-pulse mt-1"></div>
          ) : (
            <p className="text-2xl font-bold text-success mt-1">{stats.active.toLocaleString()}</p>
          )}
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-4">
          <p className="text-sm text-secondary-500">Inactive Members</p>
          {loading ? (
            <div className="h-8 w-20 bg-secondary-100 rounded animate-pulse mt-1"></div>
          ) : (
            <p className="text-2xl font-bold text-secondary-400 mt-1">{stats.inactive.toLocaleString()}</p>
          )}
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-4">
          <p className="text-sm text-secondary-500">Expired Subscriptions</p>
          {loading ? (
            <div className="h-8 w-20 bg-secondary-100 rounded animate-pulse mt-1"></div>
          ) : (
            <p className="text-2xl font-bold text-error mt-1">{stats.expired.toLocaleString()}</p>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card">
        <div className="p-4 border-b border-secondary-200 flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-secondary-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Filter Buttons */}
          <div className="flex items-center gap-2">
            {['all', 'active', 'inactive', 'expired'].map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedFilter === filter
                    ? 'bg-primary-600 text-white'
                    : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                }`}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>

          {/* Export Button */}
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-secondary-100 text-secondary-700 rounded-xl text-sm font-medium hover:bg-secondary-200 transition-colors">
            <Download size={16} />
            Export
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-secondary-500">Loading members...</p>
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Member</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Plan</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Attendance</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Join Date</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-secondary-50 transition-colors border-b border-secondary-100 last:border-b-0">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-primary-700 font-semibold text-sm">{member.avatar}</span>
                      </div>
                      <div>
                        <p className="font-medium text-secondary-900">{member.name}</p>
                        <p className="text-sm text-secondary-500">ID: #{member.id.toString().padStart(4, '0')}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <p className="text-sm text-secondary-700 flex items-center gap-1.5">
                        <Mail size={14} className="text-secondary-400" />
                        {member.email}
                      </p>
                      <p className="text-sm text-secondary-500 flex items-center gap-1.5">
                        <Phone size={14} className="text-secondary-400" />
                        {member.phone}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${
                      member.plan === 'Premium' ? 'bg-primary-100 text-primary-700' :
                      member.plan === 'Yearly' ? 'bg-amber-100 text-amber-700' :
                      'bg-secondary-100 text-secondary-600'
                    }`}>
                      {member.plan}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${getStatusBadge(member.status)}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        member.status === 'Active' ? 'bg-success' :
                        member.status === 'Expired' ? 'bg-error' : 'bg-secondary-400'
                      }`}></span>
                      {member.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-secondary-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            member.attendance >= 80 ? 'bg-success' :
                            member.attendance >= 50 ? 'bg-warning' : 'bg-error'
                          }`}
                          style={{ width: `${member.attendance}%` }}
                        />
                      </div>
                      <span className={`text-sm font-medium ${getAttendanceColor(member.attendance)}`}>
                        {member.attendance}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-secondary-600">
                    {new Date(member.join_date || member.joinDate).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </td>
                  <td className="px-6 py-4">
                    <div className="relative flex justify-end">
                      <button 
                        onClick={() => setShowActions(showActions === member.id ? null : member.id)}
                        className="p-2 rounded-lg hover:bg-secondary-100 transition-colors"
                      >
                        <MoreHorizontal size={18} className="text-secondary-500" />
                      </button>
                      
                      {showActions === member.id && (
                        <div className="absolute right-0 top-10 w-48 bg-white rounded-xl shadow-lg border border-secondary-200 py-2 z-10">
                          <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors">
                            <Eye size={16} />
                            View Profile
                          </button>
                          <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors">
                            <Edit size={16} />
                            Edit Member
                          </button>
                          <button 
                            onClick={() => handleSuspend(member.id)}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-warning hover:bg-warning-light transition-colors"
                          >
                            <UserX size={16} />
                            Suspend
                          </button>
                          <button 
                            onClick={() => handleDelete(member.id)}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-error hover:bg-error-light transition-colors"
                          >
                            <Trash2 size={16} />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-secondary-200 flex items-center justify-between">
          <p className="text-sm text-secondary-500">
            Showing <span className="font-medium">1</span> to <span className="font-medium">{members.length}</span> of <span className="font-medium">{stats.total}</span> members
          </p>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg border border-secondary-200 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors">
              <ChevronLeft size={18} />
            </button>
            <button className="px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm font-medium">1</button>
            <button className="px-3 py-1.5 rounded-lg border border-secondary-200 text-secondary-600 text-sm font-medium hover:bg-secondary-50">2</button>
            <button className="px-3 py-1.5 rounded-lg border border-secondary-200 text-secondary-600 text-sm font-medium hover:bg-secondary-50">3</button>
            <button className="p-2 rounded-lg border border-secondary-200 text-secondary-600 hover:bg-secondary-50 transition-colors">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MembersPage;
