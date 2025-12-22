import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter,
  Edit,
  Trash2,
  Eye,
  MoreHorizontal,
  FileText,
  Image,
  Calendar,
  User,
  Tag,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw
} from 'lucide-react';
import { getArticles, getArticleStats, deleteArticle } from '../api/adminApi';

const fallbackArticles = [
  {
    id: 1,
    title: '10 Best Exercises for Building Core Strength',
    excerpt: 'A comprehensive guide to strengthening your core muscles with these proven exercises...',
    author: 'Admin',
    category: 'Fitness Tips',
    status: 'Published',
    publishedAt: '2024-05-18',
    views: 1234,
    image: true
  },
  {
    id: 2,
    title: 'Nutrition Guide: Pre and Post Workout Meals',
    excerpt: 'What you eat before and after your workout can significantly impact your results...',
    author: 'Admin',
    category: 'Nutrition',
    status: 'Published',
    publishedAt: '2024-05-15',
    views: 892,
    image: true
  },
  {
    id: 3,
    title: 'Benefits of Morning vs Evening Workouts',
    excerpt: 'Discover the pros and cons of working out at different times of the day...',
    author: 'Admin',
    category: 'Fitness Tips',
    status: 'Draft',
    publishedAt: null,
    views: 0,
    image: false
  },
  {
    id: 4,
    title: 'How to Stay Motivated on Your Fitness Journey',
    excerpt: 'Tips and strategies to keep you motivated and consistent with your fitness goals...',
    author: 'Admin',
    category: 'Motivation',
    status: 'Published',
    publishedAt: '2024-05-10',
    views: 2156,
    image: true
  },
  {
    id: 5,
    title: 'Understanding Protein Requirements for Muscle Growth',
    excerpt: 'Learn how much protein you really need and the best sources for muscle building...',
    author: 'Admin',
    category: 'Nutrition',
    status: 'Draft',
    publishedAt: null,
    views: 0,
    image: true
  },
];

const categories = ['All', 'Fitness Tips', 'Nutrition', 'Motivation', 'Equipment', 'Health'];

const ArticlesPage = () => {
  const [articles, setArticles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showActions, setShowActions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0, totalViews: 0 });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [articlesData, statsData] = await Promise.all([
        getArticles(),
        getArticleStats()
      ]);
      setArticles(articlesData || fallbackArticles);
      if (statsData) {
        setStats(statsData);
      } else {
        // Calculate stats from articles if no stats endpoint
        const articleList = articlesData || fallbackArticles;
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
      setStats({
        total: fallbackArticles.length,
        published: fallbackArticles.filter(a => a.status === 'Published').length,
        drafts: fallbackArticles.filter(a => a.status === 'Draft').length,
        totalViews: fallbackArticles.reduce((sum, a) => sum + a.views, 0)
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this article?')) {
      try {
        await deleteArticle(id);
        fetchData(); // Refresh list
      } catch (err) {
        console.error('Failed to delete article:', err);
        alert('Failed to delete article');
      }
    }
  };

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || article.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || article.status.toLowerCase() === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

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
          <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm">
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
            <div className="w-10 h-10 bg-success-light rounded-xl flex items-center justify-center">
              <CheckCircle size={20} className="text-success" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Published</p>
              <p className="text-xl font-bold text-success">{stats.published}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-secondary-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-warning-light rounded-xl flex items-center justify-center">
              <Clock size={20} className="text-warning" />
            </div>
            <div>
              <p className="text-sm text-secondary-500">Drafts</p>
              <p className="text-xl font-bold text-warning">{stats.drafts}</p>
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
              <p className="text-xl font-bold text-secondary-900">{stats.totalViews.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-secondary-200 shadow-card">
        <div className="p-4 border-b border-secondary-200 flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" />
            <input
              type="text"
              placeholder="Search articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-secondary-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0">
            {categories.map((category) => (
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

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-secondary-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        {/* Articles Grid */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <div 
                key={article.id} 
                className="bg-white border border-secondary-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow"
              >
                {/* Thumbnail */}
                <div className={`h-40 ${article.image ? 'bg-gradient-to-br from-primary-100 to-primary-200' : 'bg-secondary-100'} flex items-center justify-center`}>
                  {article.image ? (
                    <Image size={48} className="text-primary-300" />
                  ) : (
                    <div className="text-center">
                      <Image size={32} className="text-secondary-300 mx-auto mb-2" />
                      <p className="text-xs text-secondary-400">No image</p>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      article.status === 'Published' 
                        ? 'bg-success-light text-success-dark' 
                        : 'bg-warning-light text-warning-dark'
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
                      {article.publishedAt && (
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(article.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                    {article.views > 0 && (
                      <span className="flex items-center gap-1">
                        <Eye size={12} />
                        {article.views.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-4 pt-4 border-t border-secondary-100">
                    <button className="flex-1 py-2 rounded-lg bg-primary-50 text-primary-600 text-sm font-medium hover:bg-primary-100 transition-colors">
                      <Edit size={14} className="inline-block mr-1" />
                      Edit
                    </button>
                    <button className="flex-1 py-2 rounded-lg bg-secondary-50 text-secondary-600 text-sm font-medium hover:bg-secondary-100 transition-colors">
                      <Eye size={14} className="inline-block mr-1" />
                      Preview
                    </button>
                    <button 
                      onClick={() => handleDelete(article.id)}
                      className="p-2 rounded-lg bg-secondary-50 text-secondary-500 hover:bg-error-light hover:text-error transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredArticles.length === 0 && (
            <div className="text-center py-12">
              <FileText size={48} className="text-secondary-300 mx-auto mb-4" />
              <p className="text-secondary-500">No articles found matching your criteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-2xl p-6 border border-primary-200">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button className="flex items-center gap-3 p-4 bg-white rounded-xl border border-secondary-200 hover:shadow-md transition-shadow text-left">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <FileText size={20} className="text-primary-600" />
            </div>
            <div>
              <p className="font-medium text-secondary-900">Create Article</p>
              <p className="text-xs text-secondary-500">Write new content</p>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 bg-white rounded-xl border border-secondary-200 hover:shadow-md transition-shadow text-left">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Tag size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-secondary-900">Manage Categories</p>
              <p className="text-xs text-secondary-500">Organize content</p>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 bg-white rounded-xl border border-secondary-200 hover:shadow-md transition-shadow text-left">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Image size={20} className="text-purple-600" />
            </div>
            <div>
              <p className="font-medium text-secondary-900">Media Library</p>
              <p className="text-xs text-secondary-500">Upload images</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ArticlesPage;
