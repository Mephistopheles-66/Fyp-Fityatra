import React, { useState, useEffect } from 'react';
import { Trophy, Star, RefreshCw, TrendingUp } from 'lucide-react';
import { getAdminLeaderboard } from '../api/adminApi';

const medalColors = {
  1: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-300', icon: '🥇' },
  2: { bg: 'bg-gray-100',   text: 'text-gray-600',   border: 'border-gray-300',   icon: '🥈' },
  3: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300', icon: '🥉' },
};

const LeaderboardPage = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminLeaderboard(20);
      setEntries(data);
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
      setError('Failed to load leaderboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const maxPoints = entries.length > 0 ? entries[0].points : 1;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Leaderboard</h1>
          <p className="text-secondary-500 mt-1">Top-performing members ranked by check-in points</p>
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

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-secondary-200 p-16 text-center shadow-card">
          <Trophy size={48} className="text-secondary-300 mx-auto mb-4" />
          <p className="text-secondary-500 font-medium">No leaderboard data yet.</p>
          <p className="text-secondary-400 text-sm mt-1">Members earn 10 points per gym check-in.</p>
        </div>
      ) : (
        <>
          {/* Podium — Top 3 */}
          {top3.length > 0 && (
            <div className="bg-white rounded-2xl border border-secondary-200 p-6 shadow-card">
              <div className="flex items-center gap-2 mb-6">
                <Star size={20} className="text-yellow-500" />
                <h2 className="text-lg font-semibold text-secondary-900">Top Performers</h2>
              </div>
              <div className="flex items-end justify-center gap-4">
                {/* 2nd place */}
                {top3[1] && (
                  <div className="flex flex-col items-center gap-2 flex-1">
                    <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center border-2 border-gray-300">
                      <span className="text-gray-700 font-bold text-lg">{top3[1].avatar}</span>
                    </div>
                    <span className="text-2xl">🥈</span>
                    <div className="text-center">
                      <p className="font-semibold text-secondary-900 text-sm truncate max-w-[80px]">{top3[1].name}</p>
                      <p className="text-xs text-secondary-500">{top3[1].points} pts</p>
                    </div>
                    <div className="w-full bg-gray-100 rounded-t-lg" style={{ height: '80px' }} />
                  </div>
                )}
                {/* 1st place */}
                {top3[0] && (
                  <div className="flex flex-col items-center gap-2 flex-1">
                    <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center border-2 border-yellow-400 ring-4 ring-yellow-200">
                      <span className="text-yellow-700 font-bold text-xl">{top3[0].avatar}</span>
                    </div>
                    <span className="text-3xl">🥇</span>
                    <div className="text-center">
                      <p className="font-bold text-secondary-900 truncate max-w-[80px]">{top3[0].name}</p>
                      <p className="text-sm text-primary-600 font-semibold">{top3[0].points} pts</p>
                    </div>
                    <div className="w-full bg-yellow-100 rounded-t-lg" style={{ height: '120px' }} />
                  </div>
                )}
                {/* 3rd place */}
                {top3[2] && (
                  <div className="flex flex-col items-center gap-2 flex-1">
                    <div className="w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center border-2 border-orange-300">
                      <span className="text-orange-700 font-bold text-lg">{top3[2].avatar}</span>
                    </div>
                    <span className="text-2xl">🥉</span>
                    <div className="text-center">
                      <p className="font-semibold text-secondary-900 text-sm truncate max-w-[80px]">{top3[2].name}</p>
                      <p className="text-xs text-secondary-500">{top3[2].points} pts</p>
                    </div>
                    <div className="w-full bg-orange-100 rounded-t-lg" style={{ height: '56px' }} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Full Rankings Table */}
          <div className="bg-white rounded-2xl border border-secondary-200 shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-secondary-200 flex items-center gap-2">
              <TrendingUp size={18} className="text-primary-600" />
              <h2 className="text-lg font-semibold text-secondary-900">Full Rankings</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-secondary-50 border-b border-secondary-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider w-16">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Points</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Total Visits</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider hidden md:table-cell">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const medal = medalColors[entry.rank];
                    const pct = maxPoints > 0 ? (entry.points / maxPoints) * 100 : 0;
                    return (
                      <tr key={entry.user_id} className="hover:bg-secondary-50 transition-colors border-b border-secondary-100 last:border-0">
                        <td className="px-6 py-4">
                          {medal ? (
                            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold border ${medal.bg} ${medal.text} ${medal.border}`}>
                              {medal.icon}
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold bg-secondary-100 text-secondary-600">
                              {entry.rank}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                              <span className="text-primary-700 font-semibold text-sm">{entry.avatar}</span>
                            </div>
                            <div>
                              <p className="font-medium text-secondary-900">{entry.name}</p>
                              <p className="text-xs text-secondary-500">{entry.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-primary-600">{entry.points}</span>
                          <span className="text-secondary-400 text-xs ml-1">pts</span>
                        </td>
                        <td className="px-6 py-4 text-secondary-600">{entry.total_visits}</td>
                        <td className="px-6 py-4 hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-secondary-100 rounded-full overflow-hidden w-24">
                              <div
                                className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs text-secondary-400">{Math.round(pct)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LeaderboardPage;
