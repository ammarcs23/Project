// src/config.js
// Central API configuration.
// window.location.hostname automatically becomes:
//   - "localhost"      when the app is opened on the laptop
//   - "192.168.x.x"    when the app is opened on the phone (via laptop IP)
// So the same code works on both devices without any manual change.

const HOST = window.location.hostname;

export const API_URL =
  process.env.REACT_APP_API_URL || `http://${HOST}:5000`;

export const API_BASE = `${API_URL}/api`;