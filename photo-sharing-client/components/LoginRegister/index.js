import React, { useState } from 'react';
import fetchModel from '../../lib/fetchModelData.js';

const empty = {
  login_name: '',
  password: '',
  confirm_password: '',
  first_name: '',
  last_name: '',
  location: '',
  description: '',
  occupation: '',
};
const postJson = (url, body) =>
  fetchModel(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export default function LoginRegister({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (register && form.password !== form.confirm_password) {
      setError('The two passwords must match.');
      return;
    }
    setBusy(true);
    try {
      if (register) {
        await postJson('/user', form);
        setRegister(false);
        setForm({ ...form, password: '', confirm_password: '' });
        setMessage('Registration successful. Please log in.');
      } else {
        const user = await postJson('/admin/login', {
          login_name: form.login_name,
          password: form.password,
        });
        onLogin(user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <form className="panel auth-card" onSubmit={submit}>
        <h2>{register ? 'Create an account' : 'Login'}</h2>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}
        <label>
          Login name
          <input
            name="login_name"
            value={form.login_name}
            onChange={change}
            required
            autoComplete="username"
          />
        </label>
        {register && (
          <>
            <div className="form-row">
              <label>
                First name
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={change}
                  required
                />
              </label>
              <label>
                Last name
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={change}
                  required
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                Location
                <input name="location" value={form.location} onChange={change} />
              </label>
              <label>
                Occupation
                <input name="occupation" value={form.occupation} onChange={change} />
              </label>
            </div>
            <label>
              Description
              <input name="description" value={form.description} onChange={change} />
            </label>
          </>
        )}
        <label>
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={change}
            required
            minLength={register ? 6 : undefined}
            autoComplete={register ? 'new-password' : 'current-password'}
          />
        </label>
        {register && (
          <label>
            Confirm password
            <input
              type="password"
              name="confirm_password"
              value={form.confirm_password}
              onChange={change}
              required
              autoComplete="new-password"
            />
          </label>
        )}
        <button className="primary auth-submit" disabled={busy}>
          {busy ? 'Please wait…' : register ? 'Register Me' : 'Login'}
        </button>
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setRegister(!register);
            setError('');
            setMessage('');
          }}
        >
          {register ? 'Already have an account? Login' : 'New user? Register'}
        </button>
      </form>
    </div>
  );
}
