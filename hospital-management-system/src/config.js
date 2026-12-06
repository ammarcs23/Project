// src/config.js
// Production: REACT_APP_API_URL set karo (jaise https://medicare-api.onrender.com)
// Local: laptop ya phone ke host se khud bana leta hai
const HOST = window.location.hostname;

export const API_URL  = process.env.REACT_APP_API_URL || `http://${HOST}:5000`;
export const API_BASE = `${API_URL}/api`;