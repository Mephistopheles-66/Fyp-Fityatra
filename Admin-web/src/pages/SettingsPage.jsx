import React, { useState, useEffect } from 'react';
import {
  Save,
  User,
  Building,
  Bell,
  Shield,
  CreditCard,
  Mail,
  Globe,
  Clock,
  MapPin,
  Phone,
  Camera,
  RefreshCw,
  QrCode,
  Download
} from 'lucide-react';
import { getSettings, updateSettings, changePassword, getGymQRCode } from '../api/adminApi';

const defaultSettings = {
  profile: {
    fullName: 'Admin User',
    email: 'admin@fityatra.com',
    phone: '+977 9841234567',
    role: 'Super Admin'
  },
  gym: {
    name: 'FitYatra Gym & Fitness Center',
    address: 'Thamel, Kathmandu, Nepal',
    contactPhone: '+977 01-4123456',
    contactEmail: 'contact@fityatra.com',
    website: 'https://fityatra.com',
    capacity: 100,
    openTime: '05:00',
    closeTime: '22:00'
  },
  notifications: {
    newMemberRegistrations: true,
    subscriptionRenewals: true,
    dailyAttendanceReports: false,
    paymentNotifications: true,
    capacityAlerts: true,
    weeklyAnalyticsDigest: false
  },
  billing: {
    currentPlan: 'Pro Plan',
    planPrice: 5000,
    billingHistory: [
      { date: '2024-05-01', desc: 'Pro Plan - Monthly', amount: 5000, status: 'Paid' },
      { date: '2024-04-01', desc: 'Pro Plan - Monthly', amount: 5000, status: 'Paid' },
      { date: '2024-03-01', desc: 'Pro Plan - Monthly', amount: 5000, status: 'Paid' },
    ]
  }
};

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState(defaultSettings);

  // Change password state
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  // QR code state
  const [gymQR, setGymQR] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await getSettings();
      if (data) {
        setSettings({ ...defaultSettings, ...data });
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
      // Keep default settings
    } finally {
      setLoading(false);
    }
  };

  const fetchGymQR = async () => {
    try {
      setQrLoading(true);
      const data = await getGymQRCode(1);
      setGymQR(data);
    } catch (err) {
      console.error('Failed to fetch QR code:', err);
    } finally {
      setQrLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab === 'gym') fetchGymQR();
  }, [activeTab]);

  const handleSave = async () => {
    try {
      setSaving(true);
      await updateSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateProfileField = (field, value) => {
    setSettings(prev => ({
      ...prev,
      profile: { ...prev.profile, [field]: value }
    }));
  };

  const updateGymField = (field, value) => {
    setSettings(prev => ({
      ...prev,
      gym: { ...prev.gym, [field]: value }
    }));
  };

  const handleChangePassword = async () => {
    setPwError('');
    setPwSuccess('');
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) {
      setPwError('All fields are required.');
      return;
    }
    if (pwForm.newPw !== pwForm.confirm) {
      setPwError('New passwords do not match.');
      return;
    }
    if (pwForm.newPw.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    setPwLoading(true);
    try {
      await changePassword({ current_password: pwForm.current, new_password: pwForm.newPw });
      setPwSuccess('Password updated successfully!');
      setPwForm({ current: '', newPw: '', confirm: '' });
    } catch (err) {
      setPwError(err.response?.data?.detail || 'Failed to change password.');
    } finally {
      setPwLoading(false);
    }
  };

  const updateNotificationField = (field, value) => {
    setSettings(prev => ({
      ...prev,
      notifications: { ...prev.notifications, [field]: value }
    }));
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'gym', label: 'Gym Details', icon: Building },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'billing', label: 'Billing', icon: CreditCard },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Settings</h1>
          <p className="text-secondary-500 mt-1">Manage your account and gym preferences</p>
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
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm disabled:opacity-50"
          >
            <Save size={18} className={saving ? 'animate-pulse' : ''} />
            {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Tabs */}
        <div className="lg:w-64 flex-shrink-0">
          <div className="bg-white rounded-2xl border border-secondary-200 shadow-card p-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-secondary-600 hover:bg-secondary-50'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1">
          <div className="bg-white rounded-2xl border border-secondary-200 shadow-card">
            {/* Profile Settings */}
            {activeTab === 'profile' && (
              <div className="p-6">
                <h2 className="text-lg font-semibold text-secondary-900 mb-6">Profile Settings</h2>
                
                {/* Avatar */}
                <div className="flex items-center gap-6 pb-6 border-b border-secondary-200 mb-6">
                  <div className="relative">
                    <div className="w-24 h-24 bg-primary-100 rounded-2xl flex items-center justify-center">
                      <span className="text-2xl font-bold text-primary-600">AD</span>
                    </div>
                    <button className="absolute -bottom-2 -right-2 w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white hover:bg-primary-700 transition-colors">
                      <Camera size={16} />
                    </button>
                  </div>
                  <div>
                    <h3 className="font-medium text-secondary-900">Profile Photo</h3>
                    <p className="text-sm text-secondary-500 mt-1">JPG, PNG or GIF. Max 2MB.</p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Full Name</label>
                    <input
                      type="text"
                      value={settings.profile.fullName}
                      onChange={(e) => updateProfileField('fullName', e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Email Address</label>
                    <input
                      type="email"
                      value={settings.profile.email}
                      onChange={(e) => updateProfileField('email', e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Phone Number</label>
                    <input
                      type="tel"
                      value={settings.profile.phone}
                      onChange={(e) => updateProfileField('phone', e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Role</label>
                    <input
                      type="text"
                      value={settings.profile.role}
                      disabled
                      className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 bg-secondary-50 text-secondary-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Gym Details */}
            {activeTab === 'gym' && (
              <div className="p-6">
                <h2 className="text-lg font-semibold text-secondary-900 mb-6">Gym Details</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Gym Name</label>
                    <input
                      type="text"
                      value={settings.gym.name}
                      onChange={(e) => updateGymField('name', e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Address</label>
                    <div className="relative">
                      <MapPin size={18} className="absolute left-4 top-3 text-secondary-400" />
                      <input
                        type="text"
                        value={settings.gym.address}
                        onChange={(e) => updateGymField('address', e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Contact Phone</label>
                    <div className="relative">
                      <Phone size={18} className="absolute left-4 top-3 text-secondary-400" />
                      <input
                        type="tel"
                        value={settings.gym.contactPhone}
                        onChange={(e) => updateGymField('contactPhone', e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Contact Email</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-4 top-3 text-secondary-400" />
                      <input
                        type="email"
                        value={settings.gym.contactEmail}
                        onChange={(e) => updateGymField('contactEmail', e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Website</label>
                    <div className="relative">
                      <Globe size={18} className="absolute left-4 top-3 text-secondary-400" />
                      <input
                        type="url"
                        value={settings.gym.website}
                        onChange={(e) => updateGymField('website', e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Capacity</label>
                    <input
                      type="number"
                      value={settings.gym.capacity}
                      onChange={(e) => updateGymField('capacity', parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-secondary-700 mb-2">Operating Hours</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="relative">
                        <Clock size={18} className="absolute left-4 top-3 text-secondary-400" />
                        <input
                          type="time"
                          value={settings.gym.openTime}
                          onChange={(e) => updateGymField('openTime', e.target.value)}
                          className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                      </div>
                      <div className="relative">
                        <Clock size={18} className="absolute left-4 top-3 text-secondary-400" />
                        <input
                          type="time"
                          value={settings.gym.closeTime}
                          onChange={(e) => updateGymField('closeTime', e.target.value)}
                          className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* QR Code Section */}
                <div className="mt-8 pt-6 border-t border-secondary-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-secondary-900 flex items-center gap-2">
                        <QrCode size={18} className="text-primary-600" />
                        Gym Check-in QR Code
                      </h3>
                      <p className="text-sm text-secondary-500 mt-1">Members scan this QR code to mark attendance, earn points and track streaks</p>
                    </div>
                    <button
                      onClick={fetchGymQR}
                      disabled={qrLoading}
                      className="inline-flex items-center gap-2 px-3 py-2 bg-secondary-100 text-secondary-700 rounded-xl text-sm font-medium hover:bg-secondary-200 transition-colors disabled:opacity-50"
                    >
                      <RefreshCw size={15} className={qrLoading ? 'animate-spin' : ''} />
                      Refresh
                    </button>
                  </div>

                  {qrLoading ? (
                    <div className="flex items-center justify-center h-64 bg-secondary-50 rounded-2xl">
                      <div className="text-center">
                        <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-sm text-secondary-500">Generating QR code...</p>
                      </div>
                    </div>
                  ) : gymQR ? (
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                      {/* QR Image */}
                      <div className="flex-shrink-0 bg-white border-2 border-secondary-200 rounded-2xl p-4 shadow-sm">
                        <img
                          src={gymQR.qr_image}
                          alt="Gym QR Code"
                          className="w-48 h-48 object-contain"
                        />
                        <p className="text-center text-xs text-secondary-400 mt-2">{gymQR.gym_name}</p>
                      </div>

                      {/* QR Details + Actions */}
                      <div className="flex-1 space-y-4">
                        <div className="bg-secondary-50 rounded-xl p-4">
                          <p className="text-xs font-medium text-secondary-500 mb-1">QR Code Value</p>
                          <p className="text-sm font-mono text-secondary-800 break-all">{gymQR.qr_code}</p>
                        </div>

                        <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 space-y-2">
                          <p className="text-sm font-medium text-primary-800">How it works</p>
                          <ul className="text-sm text-primary-700 space-y-1">
                            <li>• Member opens FitYatra app → Home → Check In</li>
                            <li>• Scans this QR code with their camera</li>
                            <li>• Attendance is recorded automatically</li>
                            <li>• Member earns +10 points per visit</li>
                            <li>• Streak is updated if they visit consecutively</li>
                          </ul>
                        </div>

                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = gymQR.qr_image;
                            link.download = `fityatra-gym-qr.png`;
                            link.click();
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors"
                        >
                          <Download size={16} />
                          Download QR Code
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-48 bg-secondary-50 rounded-2xl border-2 border-dashed border-secondary-200">
                      <QrCode size={40} className="text-secondary-300 mb-3" />
                      <p className="text-secondary-500 text-sm">No QR code found</p>
                      <button onClick={fetchGymQR} className="mt-3 text-primary-600 text-sm font-medium hover:underline">Try again</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && (
              <div className="p-6">
                <h2 className="text-lg font-semibold text-secondary-900 mb-6">Notification Preferences</h2>
                
                <div className="space-y-4">
                  {[
                    { key: 'newMemberRegistrations', label: 'New member registrations', description: 'Get notified when a new member signs up' },
                    { key: 'subscriptionRenewals', label: 'Subscription renewals', description: 'Alert when subscriptions are renewed or expired' },
                    { key: 'dailyAttendanceReports', label: 'Daily attendance reports', description: 'Receive daily summary of gym attendance' },
                    { key: 'paymentNotifications', label: 'Payment notifications', description: 'Get alerts for successful and failed payments' },
                    { key: 'capacityAlerts', label: 'Capacity alerts', description: 'Alert when gym reaches high capacity' },
                    { key: 'weeklyAnalyticsDigest', label: 'Weekly analytics digest', description: 'Receive weekly performance summary' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-4 bg-secondary-50 rounded-xl">
                      <div>
                        <p className="font-medium text-secondary-900">{item.label}</p>
                        <p className="text-sm text-secondary-500 mt-0.5">{item.description}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={settings.notifications[item.key]} 
                          onChange={(e) => updateNotificationField(item.key, e.target.checked)}
                          className="sr-only peer" 
                        />
                        <div className="w-11 h-6 bg-secondary-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Security */}
            {activeTab === 'security' && (
              <div className="p-6">
                <h2 className="text-lg font-semibold text-secondary-900 mb-6">Security Settings</h2>
                
                <div className="space-y-6">
                  {/* Change Password */}
                  <div className="pb-6 border-b border-secondary-200">
                    <h3 className="font-medium text-secondary-900 mb-4">Change Password</h3>
                    <div className="space-y-4 max-w-md">
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-2">Current Password</label>
                        <input
                          type="password"
                          value={pwForm.current}
                          onChange={e => setPwForm({ ...pwForm, current: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-2">New Password</label>
                        <input
                          type="password"
                          value={pwForm.newPw}
                          onChange={e => setPwForm({ ...pwForm, newPw: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-2">Confirm New Password</label>
                        <input
                          type="password"
                          value={pwForm.confirm}
                          onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                      </div>
                      {pwError && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{pwError}</p>}
                      {pwSuccess && <p className="text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">{pwSuccess}</p>}
                      <button
                        onClick={handleChangePassword}
                        disabled={pwLoading}
                        className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                      >
                        {pwLoading ? 'Updating...' : 'Update Password'}
                      </button>
                    </div>
                  </div>

                  {/* Two-Factor Authentication */}
                  <div className="pb-6 border-b border-secondary-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-secondary-900">Two-Factor Authentication</h3>
                        <p className="text-sm text-secondary-500 mt-1">Add an extra layer of security to your account</p>
                      </div>
                      <button className="px-4 py-2 bg-primary-100 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-200 transition-colors">
                        Enable 2FA
                      </button>
                    </div>
                  </div>

                  {/* Active Sessions */}
                  <div>
                    <h3 className="font-medium text-secondary-900 mb-4">Active Sessions</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 bg-secondary-50 rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                            <Globe size={18} className="text-primary-600" />
                          </div>
                          <div>
                            <p className="font-medium text-secondary-900">Chrome on Mac</p>
                            <p className="text-sm text-secondary-500">Kathmandu, Nepal • Current session</p>
                          </div>
                        </div>
                        <span className="px-2 py-1 bg-success-light text-success-dark text-xs font-medium rounded-lg">Active</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Billing */}
            {activeTab === 'billing' && (
              <div className="p-6">
                <h2 className="text-lg font-semibold text-secondary-900 mb-6">Billing & Subscription</h2>
                
                {/* Current Plan */}
                <div className="p-6 bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl text-white mb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-primary-100 text-sm">Current Plan</p>
                      <h3 className="text-2xl font-bold mt-1">{settings.billing.currentPlan}</h3>
                      <p className="text-primary-100 mt-2">Rs {settings.billing.planPrice.toLocaleString()} / month</p>
                    </div>
                    <button className="px-4 py-2 bg-white text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-50 transition-colors">
                      Upgrade Plan
                    </button>
                  </div>
                </div>

                {/* Billing History */}
                <h3 className="font-medium text-secondary-900 mb-4">Billing History</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-secondary-200">
                        <th className="pb-3 text-left text-sm font-semibold text-secondary-600">Date</th>
                        <th className="pb-3 text-left text-sm font-semibold text-secondary-600">Description</th>
                        <th className="pb-3 text-left text-sm font-semibold text-secondary-600">Amount</th>
                        <th className="pb-3 text-left text-sm font-semibold text-secondary-600">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {settings.billing.billingHistory.map((item, idx) => (
                        <tr key={idx} className="border-b border-secondary-100">
                          <td className="py-4 text-sm text-secondary-600">
                            {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </td>
                          <td className="py-4 text-sm text-secondary-900">{item.desc}</td>
                          <td className="py-4 text-sm font-medium text-secondary-900">Rs {item.amount.toLocaleString()}</td>
                          <td className="py-4">
                            <span className="px-2 py-1 bg-success-light text-success-dark text-xs font-medium rounded-lg">
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
