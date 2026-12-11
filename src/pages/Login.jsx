import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function Login() {
  const { login } = useAuth();
  const { notify } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState('user'); // 'user' | 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleTabSwitch = (nextTab) => {
    setTab(nextTab);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = login(email, password, tab);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    notify(`Signed in as ${res.user.name}`);
    if (res.user.role === 'admin') {
      navigate('/admin', { replace: true });
    } else {
      const target = location.state?.from;
      navigate(target && target !== '/admin' ? target : '/', { replace: true });
    }
  };

  return (
    <div className="section-silver" style={{ padding: '56px 0 84px' }}>
      <div className="container" style={{ maxWidth: '470px' }}>
        <div className="card-light" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <h1 className="section-title">
            {tab === 'admin' ? 'ADMIN LOGIN' : 'USER LOGIN'}
          </h1>

          <div className="tabs-row" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'user'}
              className={`tab-btn ${tab === 'user' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => handleTabSwitch('user')}
            >
              <Icon name="User" size={16} /> User Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'admin'}
              className={`tab-btn ${tab === 'admin' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => handleTabSwitch('admin')}
            >
              <Icon name="LayoutDashboard" size={16} /> Admin Login
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {error && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'rgba(255, 59, 78, 0.12)',
                  color: 'var(--color-red)',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 700,
                }}
              >
                {error}
              </div>
            )}

            <div className="form-field">
              <label className="form-label">Email Address</label>
              <div className="input-with-icon">
                <span className="input-lead-icon"><Icon name="Mail" size={16} /></span>
                <input
                  type="email"
                  className="form-input"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Password</label>
              <div className="input-with-icon">
                <span className="input-lead-icon"><Icon name="Lock" size={16} /></span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: '40px' }}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  title={showPwd ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPwd((p) => !p)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                  }}
                >
                  <Icon name={showPwd ? 'EyeOff' : 'Eye'} size={16} tone="silver" />
                </button>
              </div>
            </div>

            <button type="submit" className="btn-neon">
              Sign In as {tab === 'admin' ? 'Admin' : 'Customer'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 'var(--fs-sm)' }}>
            New here?{' '}
            <Link to="/register" style={{ color: 'var(--color-purple)', fontWeight: 700 }}>
              Register a Customer Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

