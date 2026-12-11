import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function Register() {
  const { register } = useAuth();
  const { notify } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = register({ name, email, password, phone });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    notify('Account created! Welcome to PRO-FIT HUB.');
    navigate('/', { replace: true });
  };

  return (
    <div className="section-silver" style={{ padding: '56px 0 84px' }}>
      <div className="container" style={{ maxWidth: '470px' }}>
        <div className="card-light" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <span className="badge badge-cyan">ATHLETE SIGNUP</span>
            <h1 className="section-title" style={{ marginTop: '8px' }}>
              CREATE ACCOUNT
            </h1>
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
              <label className="form-label">Full Name</label>
              <div className="input-with-icon">
                <span className="input-lead-icon"><Icon name="User" size={16} /></span>
                <input
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Email Address</label>
              <div className="input-with-icon">
                <span className="input-lead-icon"><Icon name="Mail" size={16} /></span>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Phone</label>
              <div className="input-with-icon">
                <span className="input-lead-icon"><Icon name="Phone" size={16} /></span>
                <input
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Password (min 6 characters)</label>
              <div className="input-with-icon">
                <span className="input-lead-icon"><Icon name="Lock" size={16} /></span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: '40px' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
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
              Register Account
            </button>
          </form>

          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
            Demo authentication, not production-secure.
          </p>

          <p style={{ textAlign: 'center', fontSize: 'var(--fs-sm)' }}>
            Already registered?{' '}
            <Link to="/login" style={{ color: 'var(--color-purple)', fontWeight: 700 }}>
              Login Here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

