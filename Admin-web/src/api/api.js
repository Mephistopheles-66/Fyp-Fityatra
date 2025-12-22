import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000/auth", 
  headers: {
    "Content-Type": "application/json",
  },
});

// Admin authentication functions
export const adminSignup = async (userData) => {
  const response = await API.post("/signup/admin", userData);
  return response.data;
};

export const adminLogin = async (loginData) => {
  // Convert to form data for OAuth2 compatibility
  const formData = new URLSearchParams();
  formData.append('username', loginData.email);
  formData.append('password', loginData.password);
  
  const response = await axios.post("http://127.0.0.1:8000/auth/token", formData, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });
  return response.data;
};

export default API;
