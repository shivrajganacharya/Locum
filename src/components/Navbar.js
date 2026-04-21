'use client';
import { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchNotifs = async () => {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        if (data.unread_count !== undefined) setUnreadCount(data.unread_count);
      } catch {}
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const isActive = (path) => pathname === path ? 'navbar-link active' : 'navbar-link';

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link href="/" className="navbar-logo">
          <span>⚡</span> <span>Locum</span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <Link href="/shifts" className={isActive('/shifts')} onClick={() => setMenuOpen(false)}>Browse Shifts</Link>
          {user && <Link href="/shifts/new" className={isActive('/shifts/new')} onClick={() => setMenuOpen(false)}>Post Shift</Link>}
          {user && <Link href="/dashboard" className={isActive('/dashboard')} onClick={() => setMenuOpen(false)}>Dashboard</Link>}
        </div>

        <div className="nav-actions">
          {user ? (
            <>
              <Link href="/dashboard?tab=notifications" className="notif-btn" title="Notifications">
                🔔
                {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </Link>
              <div className="user-menu">
                <button className="avatar-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
                  {user.full_name?.charAt(0)?.toUpperCase()}
                </button>
                {dropdownOpen && (
                  <div className="user-dropdown animate-fade">
                    <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-color)', marginBottom: '4px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{user.full_name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{user.email}</div>
                    </div>
                    <Link href="/profile" onClick={() => setDropdownOpen(false)}>👤 Profile</Link>
                    <Link href="/dashboard" onClick={() => setDropdownOpen(false)}>📊 Dashboard</Link>
                    <button onClick={() => { logout(); setDropdownOpen(false); }}>🚪 Sign Out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
          <button className="mobile-toggle" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </nav>
  );
}
