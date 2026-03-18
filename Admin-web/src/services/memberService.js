import api from '../api/adminApi';

export const fetchMembers = async (params = {}) => {
  const response = await api.get('/admin/members', { params });
  return response.data;
};

export const fetchMemberStats = async () => {
  const response = await api.get('/admin/members/stats');
  return response.data;
};

export const createMember = async (memberData) => {
  const response = await api.post('/admin/members', memberData);
  return response.data;
};

export const updateMember = async (id, memberData) => {
  const response = await api.put(`/admin/members/${id}`, memberData);
  return response.data;
};

export const deleteMember = async (id) => {
  const response = await api.delete(`/admin/members/${id}`);
  return response.data;
};

export const suspendMember = async (id) => {
  const response = await api.patch(`/admin/members/${id}/suspend`);
  return response.data;
};
