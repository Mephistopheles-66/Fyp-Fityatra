export const isAdmin = () => {
  return !!localStorage.getItem('token'); // simple JWT check
};

export const getCurrentUser = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  
  // For now, return a mock user. In production, you would decode the JWT
  // or make an API call to get current user info
  return {
    name: 'Admin User',
    email: 'admin@fityatra.com',
    role: 'admin',
    avatar: 'AU'
  };
};

export const logout = () => {
  localStorage.removeItem('adminToken');
  localStorage.removeItem('token'); // remove legacy key too
};
