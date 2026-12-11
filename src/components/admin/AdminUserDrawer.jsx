import React, { useEffect } from 'react';
import Icon from '../Icon';
import useOverlayClass from '../../hooks/useOverlayClass';
import { normalizeOrderStatus, formatOrderStatusLabel } from '../../context/StoreContext';

export default function AdminUserDrawer({
  user,
  userOrders,
  wishlistCount,
  cartItems,
  currentAdminId,
  onClose,
  onToggleBlock,
  onAskDelete,
  onViewOrder,
}) {
  useOverlayClass('admin-user-detail-drawer', Boolean(user));

  useEffect(() => {
    if (!user) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [user, onClose]);

  if (!user) return null;

  const isProtected = user.role === 'admin' || user.id === currentAdminId;
  const totalSpent = userOrders
    .filter((o) => normalizeOrderStatus(o.status) !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.finalAmount ?? o.total ?? 0) || 0), 0);
  const initials = (user.name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className="admin-modal-backdrop"
      style={{ justifyContent: 'flex-end', padding: 0 }}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="admin-user-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-drawer-title"
      >
        <div className="admin-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="admin-user-avatar">{initials}</span>
            <div>
              <h2 id="user-drawer-title" style={{ fontSize: '1.15rem', margin: 0 }}>
                {user.name}
              </h2>
              <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                <span className={`badge ${user.role === 'admin' ? 'badge-gold' : 'badge-tech'}`}>
                  {user.role.toUpperCase()}
                </span>
                <span className={`badge ${user.blocked ? 'badge-sale' : 'badge-success'}`}>
                  {user.blocked ? 'BLOCKED' : 'ACTIVE'}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="shop-drawer-close"
            aria-label="Close user details drawer"
            onClick={onClose}
          >
            <Icon name="X" size={18} tone="dark" />
          </button>
        </div>

        <div className="admin-user-drawer-body">
          <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--color-silver)', fontSize: 'var(--fs-xs)', lineHeight: 1.7 }}>
            <div><b>Email:</b> {user.email}</div>
            <div><b>Phone:</b> {user.phone || 'Not provided'}</div>
            <div><b>Joined:</b> {user.joinedAt ? new Date(user.joinedAt).toLocaleDateString('en-IN') : '—'}</div>
            <div><b>Last Login:</b> {user.lastLogin ? new Date(user.lastLogin).toLocaleString('en-IN') : 'Never'}</div>
          </div>

          <div className="admin-2up">
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--color-silver)' }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>Total Spent</span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-purple)' }}>
                ₹{totalSpent.toLocaleString('en-IN')}
              </div>
            </div>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--color-silver)' }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>Wishlist / Cart</span>
              <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                {wishlistCount} saved • {cartItems.length} in cart
              </div>
            </div>
          </div>

          {/* Saved Addresses */}
          <div>
            <strong style={{ display: 'block', marginBottom: '6px', fontSize: 'var(--fs-sm)' }}>
              Saved Addresses ({user.addresses?.length || 0})
            </strong>
            {!user.addresses?.length ? (
              <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                No saved addresses on file.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {user.addresses.map((addr) => (
                  <div key={addr.id} style={{ padding: '10px 12px', borderRadius: '8px', background: 'var(--color-silver)', fontSize: 'var(--fs-xs)' }}>
                    <b>{addr.label || 'Address'}:</b> {addr.street}, {addr.city}, {addr.state} - {addr.pinCode}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User Order History */}
          <div>
            <strong style={{ display: 'block', marginBottom: '6px', fontSize: 'var(--fs-sm)' }}>
              Order History ({userOrders.length})
            </strong>
            {userOrders.length === 0 ? (
              <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                No orders placed yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {userOrders.map((o) => {
                  const st = normalizeOrderStatus(o.status);
                  return (
                    <div key={o.id} className="admin-item-row" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 'var(--fs-xs)' }}>
                          {o.id} • ₹{(o.finalAmount ?? o.total ?? 0).toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted-light)' }}>
                          {formatOrderStatusLabel(st)} • {new Date(o.date).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => onViewOrder(o)}
                      >
                        View
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="admin-modal-foot">
          <button
            type="button"
            className="btn-ghost"
            disabled={isProtected}
            title={isProtected ? 'Admin and own account are protected' : undefined}
            onClick={() => onToggleBlock(user.id)}
          >
            <Icon name={user.blocked ? 'CheckCircle2' : 'Ban'} size={16} tone="orange" />
            {user.blocked ? 'Unblock User' : 'Block User'}
          </button>
          <button
            type="button"
            className="btn-ghost order-cancel-btn"
            disabled={isProtected}
            title={isProtected ? 'Admin and own account are protected' : undefined}
            onClick={() => onAskDelete(user)}
          >
            <Icon name="Trash2" size={16} tone="sale" /> Delete User
          </button>
        </div>
      </aside>
    </div>
  );
}
