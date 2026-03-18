import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  FileText,
  Image,
  Calendar,
  User,
  Clock,
  CheckCircle,
  RefreshCw,
  X,
  Save,
  Send
} from 'lucide-react';
import { getArticles, getArticleStats, deleteArticle, createArticle, updateArticle, publishArticle } from '../api/adminApi';

const fallbackArticles = [];

const CATEGORIES = ['Fitness Tips', 'Nutrition', 'Motivation', 'Equipment', 'Health'];
const FILTER_CATEGORIES = ['All', ...CATEGORIES];

const emptyForm = { title: '', excerpt: '', content: '', category: 'Fitness Tips' };

const ArticlesPage = () => {
  const [articles, setArticles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0, totalViews: 0 });

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [articlesData, statsData] = await Promise.all([
        getArticles(),
        getArticleStats()
      ]);
      const articleList = articlesData?.articles ?? (Array.isArray(articlesData) ? articlesData : fallbackArticles);
      setArticles(articleList);
      if (statsData) {
        setStats({ ...statsData, totalViews: statsData.total_views ?? statsData.totalViews ?? 0 });
      } else {
        setStats({
          total: articleList.length,
          published: articleList.filter(a => a.status === 'Published').length,
          drafts: articleList.filter(a => a.status === 'Draft').length,
          totalViews: articleList.reduce((sum, a) => sum + (a.views || 0), 0)
        });
      }
    } catch (err) {
      console.error('Failed to fetch articles:', err);
      setArticles(fallbackArticles);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ---- Create ----
  const openCreateModal = () => {
    setForm(emptyForm);
    setFormError('');
    setShowCreateModal(true);
  };

  const handleCreate = async () => {
    if (!form.title.trim() || !form.excerpt.trim() || !form.content.trim()) {
      setFormError('Title, excerpt, and content are required.');
      return;
    }
    setFormLoading(true);
    setFormError('');
    try {
      await createArticle({ title: form.title, excerpt: form.excerpt, content: form.content, category: form.category });
      setShowCreateModal(false);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to create article.');
    } finally {
      setFormLoading(false);
    }
  };

  // ---- Edit ----
  const openEditModal = (article) => {
    setEditingArticle(article);
    setForm({
      title: article.title || '',
      excerpt: article.excerpt || '',
      content: article.content || '',
      category: article.category || 'Fitness Tips'
    });
    setFormError('');
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    if (!form.title.trim() || !form.excerpt.trim() || !form.content.trim()) {
      setFormError('Title, excerpt, and content are required.');
      return;
    }
    setFormLoading(true);
    setFormError('');
    try {
      await updateArticle(editingArticle.id, { title: form.title, excerpt: form.excerpt, content: form.content, category: form.category });
      setShowEditModal(false);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to update article.');
    } finally {
      setFormLoading(false);
    }
  };

  // ---- Publish ----
  const handlePublish = async (article) => {
    if (!window.confirm(`Publish "${article.title}"?`)) return;
    try {
      await publishArticle(article.id);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to publish article.');
    }
  };

  // ---- Delete ----
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    try {
      await deleteArticle(id);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete article.');
    }
  };

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || article.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || article.status?.toLowerCase() === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // ---- Shared form fields ----
  const ArticleFormFields = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-secondary-700 mb-1">Title *</label>
        <input
          type="text"
          value={form.title}
          onChange={e => setForm({ ...form, title: e.target.value })}
          placeholder="Article title"
          className="w-full px-3 py-2 border border-secondary-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-secondary-700 mb-1">Category *</label>
        <select
          value={form.category}
          onChange={e => setForm({ ...form, category: e.target.value })}
          className="w-full px-3 py-2 border border-secondary-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-secondary-700 mb-1">Excerpt *</label>
        <textarea
          rows={2}
          value={form.excerpt}
          onChange={e => setForm({ ...form, excerpt: e.target.value })}
          placeholder="Short description (shown in article cards)"
          className="w-full px-3 py-2 border border-secondary-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-secondary-700 mb-1">Content *</label>
        <textarea
          rows={6}
          value={form.content}
          onChange={e => setForm({ ...form, content: e.target.value })}
          placeholder="Full article content..."
          className="w-full px-3 py-2 border border-secondary-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
        />
      </div>
      {formError && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Articles</h1>
          <p className="text-secondary-500 mt-1">Manage fitness content and blog posts</p>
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
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Plus size={18} />
            New Article
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
              <FileText size={20} className="text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Total Articles</p>
              <p className="text-xl font-bold text-secondary-900">{stats.total}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <CheckCircle size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Published</p>
              <p className="text-xl font-bold text-green-600">{stats.published}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <Clock size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Drafts</p>
              <p className="text-xl font-bold text-amber-600">{stats.drafts}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-secondary-100 rounded-xl flex items-center justify-center">
              <Eye size={20} className="text-secondary-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Total Views</p>
              <p className="text-xl font-bold text-secondary-900">{(stats.totalViews ?? 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card">
        <div className="p-4 border-b border-secondary-200 flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" />
            <input
              type="text"
              placeholder="Search articles..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-secondary-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0">
            {FILTER_CATEGORIES.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === category
                    ? 'bg-primary-600 text-white'
                    : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-secondary-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        {/* Articles Grid */}
        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-secondary-400">Loading articles...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredArticles.map(article => (
                <div
                  key={article.id}
                  className="bg-white border border-secondary-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow"
                >
                  {/* Thumbnail */}
                  <div className="h-40 bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
                    <Image size={48} className="text-primary-300" />
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        article.status === 'Published'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {article.status}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-secondary-100 text-secondary-600">
                        {article.category}
                      </span>
                    </div>

                    <h3 className="font-semibold text-secondary-900 line-clamp-2 mb-2">
                      {article.title}
                    </h3>
                    <p className="text-sm text-secondary-500 line-clamp-2 mb-4">
                      {article.excerpt}
                    </p>

                    <div className="flex items-center justify-between text-xs text-secondary-400">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <User size={12} />
                          {article.author}
                        </span>
                        {article.published_at && (
                          <span className="flex items-center gap-1">
                            <Calendar size={12} />
                            {new Date(article.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                      {(article.views ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <Eye size={12} />
                          {(article.views ?? 0).toLocaleString()}
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-secondary-100">
                      <button
                        onClick={() => openEditModal(article)}
                        className="flex-1 py-2 rounded-lg bg-primary-50 text-primary-600 text-sm font-medium hover:bg-primary-100 transition-colors"
                      >
                        <Edit size={14} className="inline-block mr-1" />
                        Edit
                      </button>
                      {article.status !== 'Published' && (
                        <button
                          onClick={() => handlePublish(article)}
                          className="flex-1 py-2 rounded-lg bg-green-50 text-green-600 text-sm font-medium hover:bg-green-100 transition-colors"
                        >
                          <Send size={14} className="inline-block mr-1" />
                          Publish
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(article.id)}
                        className="p-2 rounded-lg bg-secondary-50 text-secondary-500 hover:bg-red-50 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && filteredArticles.length === 0 && (
            <div className="text-center py-12">
              <FileText size={48} className="text-secondary-300 mx-auto mb-4" />
              <p className="text-secondary-500 mb-4">No articles found</p>
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
              >
                <Plus size={16} />
                Create First Article
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ---- Create Article Modal ---- */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-secondary-200">
              <h2 className="text-lg font-semibold text-secondary-900">New Article</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
                <X size={20} className="text-secondary-500" />
              </button>
            </div>
            <div className="p-6">
              <ArticleFormFields />
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-secondary-200 text-secondary-700 font-medium text-sm hover:bg-secondary-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={formLoading}
                className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white font-medium text-sm hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save size={16} />
                {formLoading ? 'Saving...' : 'Save as Draft'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Edit Article Modal ---- */}
      {showEditModal && editingArticle && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-secondary-200">
              <h2 className="text-lg font-semibold text-secondary-900">Edit Article</h2>
              <button onClick={() => setShowEditModal(false)} className="p-2 rounded-lg hover:bg-secondary-100 transition-colors">
                <X size={20} className="text-secondary-500" />
              </button>
            </div>
            <div className="p-6">
              <ArticleFormFields />
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-secondary-200 text-secondary-700 font-medium text-sm hover:bg-secondary-50"
              >
                Cancel
              </button>
              {editingArticle.status !== 'Published' && (
                <button
                  onClick={async () => {
                    setFormLoading(true);
                    setFormError('');
                    try {
                      await updateArticle(editingArticle.id, { title: form.title, excerpt: form.excerpt, content: form.content, category: form.category });
                      await publishArticle(editingArticle.id);
                      setShowEditModal(false);
                      fetchData();
                    } catch (err) {
                      setFormError(err.response?.data?.detail || 'Failed to publish.');
                    } finally {
                      setFormLoading(false);
                    }
                  }}
                  disabled={formLoading}
                  className="flex-1 py-2.5 rounded-xl bg-green-600 text-white font-medium text-sm hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Send size={16} />
                  Save & Publish
                </button>
              )}
              <button
                onClick={handleEdit}
                disabled={formLoading}
                className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white font-medium text-sm hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save size={16} />
                {formLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArticlesPage;
