import React, { useEffect, useMemo, useState } from 'react';
import {
  Mail,
  Phone,
  MoreHorizontal,
  Edit,
  Trash2,
  UserX,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { fetchMembers, deleteMember, suspendMember } from '../services/memberService';

const getStatusBadge = (status) => {
  const styles = {
    Active: 'bg-success-light text-success-dark',
    Inactive: 'bg-secondary-100 text-secondary-600',
    Expired: 'bg-error-light text-error-dark',
  };
  return styles[status] || styles.Inactive;
};

const getAttendanceColor = (pct) => {
  if (pct >= 80) return 'text-success';
  if (pct >= 50) return 'text-warning';
  return 'text-error';
};

const getInitials = (name = '') => {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
};

const UsersTable = ({
  searchQuery,
  selectedFilter,
  currentPage,
  onPageChange,
  pageSize = 10,
  refreshKey = 0,
  onEditMember,
  onDataChange,
}) => {
  const [members, setMembers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showActions, setShowActions] = useState(null);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(totalCount / pageSize));
  }, [pageSize, totalCount]);

  const maxButtons = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
  let endPage = Math.min(totalPages, startPage + maxButtons - 1);
  if (endPage - startPage < maxButtons - 1) {
    startPage = Math.max(1, endPage - maxButtons + 1);
  }
  const pageNumbers = [];
  for (let i = startPage; i <= endPage; i += 1) {
    pageNumbers.push(i);
  }

  const loadMembers = async () => {
    try {
      setLoading(true);
      setError('');
      const skip = (currentPage - 1) * pageSize;
      const data = await fetchMembers({
        search: searchQuery,
        status: selectedFilter,
        skip,
        limit: pageSize,
      });

      const rows = data.members || [];
      const count = data.total || 0;

      setMembers(rows);
      setTotalCount(count);
      onDataChange?.({ members: rows, totalCount: count });
    } catch (err) {
      console.error('Failed to fetch members:', err);
      setMembers([]);
      setTotalCount(0);
      setError('Failed to load members. Please try again.');
      onDataChange?.({ members: [], totalCount: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedFilter, currentPage, pageSize, refreshKey]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this member?')) {
      return;
    }

    try {
      await deleteMember(id);
      setShowActions(null);
      loadMembers();
    } catch (err) {
      console.error('Failed to delete member:', err);
      setError('Delete failed. Please try again.');
      setShowActions(null);
    }
  };

  const handleSuspend = async (id) => {
    if (!window.confirm('Are you sure you want to suspend this member?')) {
      return;
    }

    try {
      await suspendMember(id);
      setShowActions(null);
      loadMembers();
    } catch (err) {
      console.error('Failed to suspend member:', err);
      setError('Suspend failed. Please try again.');
      setShowActions(null);
    }
  };

  return (
    <div>
      {error && (
        <div className="mx-4 mt-4 p-3 rounded-xl bg-error-light text-error text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={loadMembers}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white text-error text-xs font-medium"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-secondary-500">Loading members...</p>
        </div>
      ) : members.length === 0 ? (
        <div className="p-8 text-center text-secondary-500">No members found.</div>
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
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-secondary-50 transition-colors border-b border-secondary-100 last:border-b-0">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-primary-700 font-semibold text-sm">{member.avatar || getInitials(member.name)}</span>
                      </div>
                      <div>
                        <p className="font-medium text-secondary-900">{member.name}</p>
                        <p className="text-sm text-secondary-500">ID: #{String(member.id).padStart(4, '0')}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <p className="text-sm text-secondary-700 flex items-center gap-1.5">
                        <Mail size={14} className="text-secondary-400" />
                        {member.email}
                      </p>
                      {member.phone && (
                        <p className="text-sm text-secondary-500 flex items-center gap-1.5">
                          <Phone size={14} className="text-secondary-400" />
                          {member.phone}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${
                      member.plan === 'Premium'
                        ? 'bg-primary-100 text-primary-700'
                        : member.plan === 'Yearly'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-secondary-100 text-secondary-600'
                    }`}>
                      {member.plan || 'Basic'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${getStatusBadge(member.status)}`}>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          member.status === 'Active'
                            ? 'bg-success'
                            : member.status === 'Expired'
                            ? 'bg-error'
                            : 'bg-secondary-400'
                        }`}
                      ></span>
                      {member.status || 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-secondary-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            member.attendance >= 80 ? 'bg-success' : member.attendance >= 50 ? 'bg-warning' : 'bg-error'
                          }`}
                          style={{ width: `${member.attendance || 0}%` }}
                        />
                      </div>
                      <span className={`text-sm font-medium ${getAttendanceColor(member.attendance || 0)}`}>
                        {member.attendance || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-secondary-600">
                    {new Date(member.join_date || member.joinDate || Date.now()).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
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
                          <button
                            onClick={() => {
                              onEditMember?.(member);
                              setShowActions(null);
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors"
                          >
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

      <div className="px-6 py-4 border-t border-secondary-200 flex items-center justify-between">
        <p className="text-sm text-secondary-500">
          Showing <span className="font-medium">{totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{' '}
          <span className="font-medium">{Math.min(currentPage * pageSize, totalCount)}</span> of{' '}
          <span className="font-medium">{totalCount}</span> members
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1 || loading}
            className="p-2 rounded-lg border border-secondary-200 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          {pageNumbers.map((num) => (
            <button
              key={num}
              onClick={() => onPageChange(num)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                num === currentPage
                  ? 'bg-primary-600 text-white'
                  : 'border border-secondary-200 text-secondary-600 hover:bg-secondary-50'
              }`}
            >
              {num}
            </button>
          ))}
          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || loading}
            className="p-2 rounded-lg border border-secondary-200 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default UsersTable;
