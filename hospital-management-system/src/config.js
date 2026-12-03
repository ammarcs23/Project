// src/config.js
// "localhost" on the laptop, "192.168.x.x" on the phone.
const HOST = window.location.hostname;

export const API_URL  = `http://${HOST}:5000`;
export const API_BASE = `${API_URL}/api`;
