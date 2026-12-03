// src/services/authService.js
// Keep this file at: src/services/authService.js

import { API_BASE } from '../config';

const API = API_BASE;

// ── Shared helper ─────────────────────────────
// Always returns an object like { success, message, ... }
// even if the server is unreachable or sends a non-JSON response.
const postJSON = async (url, body) => {
    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        const data = await res.json().catch(() => null);

        if (!data) {
            return {
                success: false,
                message: `Unexpected server response (HTTP ${res.status}).`,
            };
        }
        return data;
    } catch (err) {
        return {
            success: false,
            message: 'Cannot connect to server. Please check your network.',
        };
    }
};

// ── Login ─────────────────────────────────────
// Email is trimmed and lowercased (mobile keyboards often add a capital
// letter or a trailing space). Password is sent exactly as typed.
export const loginUser = ({ email, password, role, doctorId }) =>
    postJSON(`${API}/auth/login`, {
        email: String(email || '').trim().toLowerCase(),
        password,
        role: String(role || '').toLowerCase(),
        doctorId,
    });

// ── Register (Patient) ───────────────────────
export const registerUser = ({ name, email, password }) =>
    postJSON(`${API}/auth/register`, {
        name: String(name || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        password,
    });

// ── Save token to localStorage ───────────────
export const saveAuth = (token, user) => {
    localStorage.setItem('hospital_token', token);
    localStorage.setItem('hospital_user', JSON.stringify(user));
};

// ── Get saved user ───────────────────────────
export const getUser = () => {
    try {
        const user = localStorage.getItem('hospital_user');
        return user ? JSON.parse(user) : null;
    } catch {
        return null;
    }
};

// ── Get token ────────────────────────────────
export const getToken = () => localStorage.getItem('hospital_token');

// ── Logout ──────────────────────────────────
export const logout = () => {
    localStorage.removeItem('hospital_token');
    localStorage.removeItem('hospital_user');
};