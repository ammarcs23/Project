import {
  loginUser,
  registerUser,
  saveAuth,
  getUser,
  getToken,
  logout,
} from './Authservice.test';

// Helper: fake fetch that returns a JSON body
const fakeFetch = (data, status = 200) =>
  jest.fn().mockResolvedValue({ status, json: () => Promise.resolve(data) });

describe('Authservice - API helpers', () => {
  test('TC-01: loginUser trims and lowercases email and role before sending', async () => {
    global.fetch = fakeFetch({ success: true });

    await loginUser({ email: '  Ali@Test.COM ', password: 'Secret1', role: 'Patient' });

    const [url, options] = global.fetch.mock.calls[0];
    const body = JSON.parse(options.body);
    expect(url).toContain('/auth/login');
    expect(options.method).toBe('POST');
    expect(body.email).toBe('ali@test.com');
    expect(body.role).toBe('patient');
    expect(body.password).toBe('Secret1'); // password must not be changed
  });

  test('TC-01: loginUser returns the server response when it is valid JSON', async () => {
    global.fetch = fakeFetch({ success: true, token: 'abc123' });

    const result = await loginUser({ email: 'a@b.com', password: 'x', role: 'doctor' });

    expect(result).toEqual({ success: true, token: 'abc123' });
  });

  test('TC-02: loginUser returns a failure message when the server sends non-JSON', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 500,
      json: () => Promise.reject(new Error('not json')),
    });

    const result = await loginUser({ email: 'a@b.com', password: 'x', role: 'patient' });

    expect(result).toEqual({
      success: false,
      message: 'Unexpected server response (HTTP 500).',
    });
  });

  test('loginUser returns a friendly message when the server is unreachable', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network down'));

    const result = await loginUser({ email: 'a@b.com', password: 'x', role: 'patient' });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Cannot connect to server/);
  });

  test('TC-05: registerUser trims the name and lowercases the email', async () => {
    global.fetch = fakeFetch({ success: true });

    await registerUser({ name: '  Ahmed Khan ', email: ' AHMED@Mail.com ', password: 'Pass123' });

    const [url, options] = global.fetch.mock.calls[0];
    const body = JSON.parse(options.body);
    expect(url).toContain('/auth/register');
    expect(body.name).toBe('Ahmed Khan');
    expect(body.email).toBe('ahmed@mail.com');
  });
});

describe('Authservice - session storage', () => {
  beforeEach(() => localStorage.clear());

  test('saveAuth stores the token and user, and they can be read back', () => {
    saveAuth('token-1', { name: 'Sara', role: 'patient' });

    expect(getToken()).toBe('token-1');
    expect(getUser()).toEqual({ name: 'Sara', role: 'patient' });
  });

  test('logout removes the token and user', () => {
    saveAuth('token-1', { name: 'Sara' });

    logout();

    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  test('getUser returns null when the stored data is corrupted', () => {
    localStorage.setItem('hospital_user', '{not valid json');

    expect(getUser()).toBeNull();
  });
});