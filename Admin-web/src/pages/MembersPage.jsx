import React, { useState, useEffect } from 'react';
import {
  Search, Download, Plus, MoreHorizontal, Mail, Phone,
  Edit, Trash2, Eye, UserX, ChevronLeft, ChevronRight,
  RefreshCw, X, Save, User
} from 'lucide-react';
import { getMembers, getMemberStats, deleteMember, suspendMember, createMember, updateMember, getMemberById } from '../api/adminApi';

// ─── Modal ────────────────────────────────────────────────────────────────────
const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
      <div className="flex items-center justify-between px-6 py-4 border-b border-secondary-200">
        <h2 className="text-lg font-bold text-secondary-900">{title}</h2>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
          <X size={18} className="text-secondary-500" />
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  </div>
);

// ─── Field ────────────────────────────────────────────────────────────────────
const Field = ({ label, type = 'text', value, onChange, placeholder, required }) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-secondary-700">
      {label}{required && <span className="text-error ml-1">*</span>}
    </label>
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className="w-full px-3 py-2.5 border border-secondary-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
    />
  </div>
);

const EMPTY_FORM = { name: '', email: '', password: '' };

const MembersPage = () => {
  const [members, setMembers]         = useState([]);
  const [stats, setStats]             = useState({ total: 0, active: 0, inactive: 0, expired: 0 });
  const [loading, setLoading]         = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showActions, setShowActions] = useState(null);

  // Modal state
  const [modal, setModal]   = useState(null); // 'add' | 'edit' | 'view'
  const [form, setForm]     = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [viewMember, setViewMember] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  // ── fetch ──────────────────────────────────────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const [membersData, statsData] = await Promise.all([
        getMembers({ search: searchQuery, status: selectedFilter }),
        getMemberStats(),
      ]);
      setMembers(membersData.members || []);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to fetch members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [searchQuery, selectedFilter]);

  // ── delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this member permanently?')) return;
    try { await deleteMember(id); fetchData(); }
    catch (err) { alert('Failed to delete: ' + (err.response?.data?.detail || err.message)); }
    setShowActions(null);
  };

  // ── suspend ────────────────────────────────────────────────────────────────
  const handleSuspend = async (id) => {
    if (!window.confirm('Suspend this member? Their active subscriptions will be deactivated.')) return;
    try { await suspendMember(id); fetchData(); }
    catch (err) { alert('Failed to suspend: ' + (err.response?.data?.detail || err.message)); }
    setShowActions(null);
  };

  // ── view profile ───────────────────────────────────────────────────────────
  const handleView = async (id) => {
    setShowActions(null);
    setModal('view');
    setViewLoading(true);
    try {
      const data = await getMemberById(id);
      setViewMember(data);
    } catch { setViewMember(null); }
    finally { setViewLoading(false); }
  };

  // ── open add ───────────────────────────────────────────────────────────────
  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
    setFormError('');
    setModal('add');
  };

  // ── open edit ──────────────────────────────────────────────────────────────
  const openEdit = (member) => {
    setForm({ name: member.name, email: member.email, password: '' });
    setEditId(member.id);
    setFormError('');
    setModal('edit');
    setShowActions(null);
  };

  // ── save (create or update) ────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) {
      setFormError('Name and email are required.');
      return;
    }
    if (modal === 'add' && !form.password.trim()) {
      setFormError('Password is required for new members.');
      return;
    }
    try {
      setSaving(true);
      if (modal === 'add') {
        await createMember(form);
      } else {
        const payload = { name: form.name, email: form.email };
        await updateMember(editId, payload);
      }
      setModal(null);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── helpers ────────────────────────────────────────────────────────────────
  const getStatusBadge = (status) => ({
    Active:   'bg-success-light text-success-dark',
    Inactive: 'bg-secondary-100 text-secondary-600',
    Expired:  'bg-error-light text-error-dark',
  }[status] || 'bg-secondary-100 text-secondary-600');

  const getDotColor = (status) => ({
    Active: 'bg-success', Expired: 'bg-error',
  }[status] || 'bg-secondary-400');

  const getAttendanceColor = (p) =>
    p >= 80 ? 'text-success' : p >= 50 ? 'text-warning' : 'text-error';

  const getBarColor = (p) =>
    p >= 80 ? 'bg-success' : p >= 50 ? 'bg-warning' : 'bg-error';

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* ── Add Member Modal ── */}
      {modal === 'add' && (
        <Modal title="Add New Member" onClose={() => setModal(null)}>
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Full Name" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="e.g. Rajesh Kumar" required />
            <Field label="Email" type="email" value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} placeholder="member@email.com" required />
            <Field label="Password" type="password" value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))} placeholder="Temporary password" required />
            {formError && <p className="text-sm text-error bg-error-light px-3 py-2 rounded-lg">{formError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border border-secondary-200 text-secondary-700 text-sm font-medium hover:bg-secondary-50">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60">
                <Save size={16} />{saving ? 'Creating...' : 'Create Member'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Edit Member Modal ── */}
      {modal === 'edit' && (
        <Modal title="Edit Member" onClose={() => setModal(null)}>
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Full Name" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="Full name" required />
            <Field label="Email" type="email" value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} placeholder="email@example.com" required />
            {formError && <p className="text-sm text-error bg-error-light px-3 py-2 rounded-lg">{formError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border border-secondary-200 text-secondary-700 text-sm font-medium hover:bg-secondary-50">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60">
                <Save size={16} />{saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── View Profile Modal ── */}
      {modal === 'view' && (
        <Modal title="Member Profile" onClose={() => setModal(null)}>
          {viewLoading ? (
            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
          ) : viewMember ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-primary-700 font-bold text-xl">{viewMember.name?.slice(0,2).toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-bold text-secondary-900 text-lg">{viewMember.name}</p>
                  <p className="text-secondary-500 text-sm">{viewMember.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-secondary-50 rounded-xl p-3">
                  <p className="text-secondary-500 text-xs">Member Since</p>
                  <p className="font-semibold text-secondary-900">{viewMember.created_at ? new Date(viewMember.created_at).toLocaleDateString() : '—'}</p>
                </div>
                <div className="bg-secondary-50 rounded-xl p-3">
                  <p className="text-secondary-500 text-xs">Total Visits</p>
                  <p className="font-semibold text-secondary-900">{viewMember.attendance_count ?? 0}</p>
                </div>
                <div className="bg-secondary-50 rounded-xl p-3">
                  <p className="text-secondary-500 text-xs">Subscription</p>
                  <p className="font-semibold text-secondary-900">{viewMember.subscription ? (viewMember.subscription.is_active ? 'Active' : 'Expired') : 'None'}</p>
                </div>
                <div className="bg-secondary-50 rounded-xl p-3">
                  <p className="text-secondary-500 text-xs">Expires</p>
                  <p className="font-semibold text-secondary-900">{viewMember.subscription?.end_date ? new Date(viewMember.subscription.end_date).toLocaleDateString() : '—'}</p>
                </div>
              </div>
              {viewMember.recent_attendance?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-secondary-600 uppercase tracking-wider mb-2">Recent Check-ins</p>
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {viewMember.recent_attendance.map((a, i) => (
                      <div key={i} className="flex justify-between text-sm px-3 py-1.5 bg-secondary-50 rounded-lg">
                        <span className="text-secondary-700">{a.date}</span>
                        <span className="text-secondary-500">{a.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-secondary-500 text-center py-6">Could not load member profile.</p>
          )}
        </Modal>
      )}

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Members</h1>
          <p className="text-secondary-500 mt-1">Manage your gym members and their subscriptions</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchData} disabled={loading} className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary-100 text-secondary-700 rounded-xl font-medium text-sm hover:bg-secondary-200 transition-colors">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={openAdd} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm">
            <Plus size={18} />Add Member
          </button>
        </div>
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Members',         value: stats.total,    color: 'text-secondary-900' },
          { label: 'Active Members',        value: stats.active,   color: 'text-success' },
          { label: 'Inactive Members',      value: stats.inactive, color: 'text-secondary-400' },
          { label: 'Expired Subscriptions', value: stats.expired,  color: 'text-error' },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-xl border border-secondary-200 p-4">
            <p className="text-sm text-secondary-500">{c.label}</p>
            {loading ? <div className="h-8 w-20 bg-secondary-100 rounded animate-pulse mt-1" /> :
              <p className={`text-2xl font-bold mt-1 ${c.color}`}>{(c.value ?? 0).toLocaleString()}</p>}
          </div>
        ))}
      </div>

      {/* ── Table Card ── */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card">
        {/* Filters */}
        <div className="p-4 border-b border-secondary-200 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" />
            <input type="text" placeholder="Search by name or email..." value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-secondary-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {['all', 'active', 'inactive'].map(f => (
              <button key={f} onClick={() => setSelectedFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedFilter === f ? 'bg-primary-600 text-white' : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'}`}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-secondary-100 text-secondary-700 rounded-xl text-sm font-medium hover:bg-secondary-200">
            <Download size={16} />Export
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto" />
            <p className="mt-4 text-secondary-500">Loading members...</p>
          </div>
        ) : members.length === 0 ? (
          <div className="p-16 text-center">
            <User size={40} className="text-secondary-300 mx-auto mb-3" />
            <p className="text-secondary-500 font-medium">No members found</p>
            <button onClick={openAdd} className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700">
              <Plus size={16} />Add First Member
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary-50 border-b border-secondary-200">
                <tr>
                  {['Member','Contact','Plan','Status','Attendance','Join Date','Actions'].map(h => (
                    <th key={h} className={`px-6 py-4 text-xs font-semibold text-secondary-600 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map(member => (
                  <tr key={member.id} className="hover:bg-secondary-50 transition-colors border-b border-secondary-100 last:border-b-0">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-primary-700 font-semibold text-sm">{member.avatar}</span>
                        </div>
                        <div>
                          <p className="font-medium text-secondary-900">{member.name}</p>
                          <p className="text-xs text-secondary-500">#{member.id.toString().padStart(4,'0')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-secondary-700 flex items-center gap-1.5"><Mail size={13} className="text-secondary-400" />{member.email}</p>
                      <p className="text-sm text-secondary-500 flex items-center gap-1.5 mt-0.5"><Phone size={13} className="text-secondary-400" />{member.phone}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${member.plan === 'Premium' ? 'bg-primary-100 text-primary-700' : member.plan === 'Yearly' ? 'bg-amber-100 text-amber-700' : 'bg-secondary-100 text-secondary-600'}`}>
                        {member.plan}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${getStatusBadge(member.status)}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${getDotColor(member.status)}`} />{member.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-secondary-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${getBarColor(member.attendance)}`} style={{ width: `${member.attendance}%` }} />
                        </div>
                        <span className={`text-sm font-medium ${getAttendanceColor(member.attendance)}`}>{member.attendance}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-600">
                      {member.join_date ? new Date(member.join_date).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' }) : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="relative flex justify-end">
                        <button onClick={() => setShowActions(showActions === member.id ? null : member.id)}
                          className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
                          <MoreHorizontal size={18} className="text-secondary-500" />
                        </button>
                        {showActions === member.id && (
                          <div className="absolute right-0 top-10 w-48 bg-white rounded-xl shadow-lg border border-secondary-200 py-2 z-10">
                            <button onClick={() => handleView(member.id)} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50">
                              <Eye size={15} />View Profile
                            </button>
                            <button onClick={() => openEdit(member)} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50">
                              <Edit size={15} />Edit Member
                            </button>
                            <button onClick={() => handleSuspend(member.id)} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-warning hover:bg-warning-light">
                              <UserX size={15} />Suspend
                            </button>
                            <button onClick={() => handleDelete(member.id)} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-error hover:bg-error-light">
                              <Trash2 size={15} />Delete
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

        {/* Footer */}
        <div className="px-6 py-4 border-t border-secondary-200 flex items-center justify-between">
          <p className="text-sm text-secondary-500">
            Showing <span className="font-medium">{members.length}</span> of <span className="font-medium">{stats.total}</span> members
          </p>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg border border-secondary-200 text-secondary-600 hover:bg-secondary-50 disabled:opacity-40"><ChevronLeft size={18} /></button>
            <button className="px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm font-medium">1</button>
            <button className="p-2 rounded-lg border border-secondary-200 text-secondary-600 hover:bg-secondary-50"><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>

      {/* Close dropdown on outside click */}
      {showActions && <div className="fixed inset-0 z-0" onClick={() => setShowActions(null)} />}
    </div>
  );
};

export default MembersPage;
