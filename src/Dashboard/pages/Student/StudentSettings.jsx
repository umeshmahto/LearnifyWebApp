import { useEffect, useState } from 'react';
import { BookOpen, Check, Lock, Mail, MapPin, Phone, RefreshCw, Shield, User } from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import { useAuth } from '../../../auth/AuthContext';
import { api } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

export default function StudentSettings() {
  const { name, email, registrationNo, login } = useAuth();
  const [profile, setProfile] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/api/user/me')
      .then((response) => {
        if (active && response.data?.data) {
          setProfile(response.data.data);
        }
      })
      .catch(() => {
        // Fall back to JWT identity claims if profile lookup fails.
      });
    return () => { active = false; };
  }, []);

  const displayName = profile?.fullname || name || 'Student account';
  const displayEmail = profile?.email || email || 'Not available';
  const displayRegNo = profile?.registrationNo || registrationNo || 'Not available';
  const locationText = [profile?.city, profile?.state, profile?.country].filter(Boolean).join(', ');
  const initials = displayName.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const response = await api.post('/api/user/change-password', {
        currentPassword,
        newPassword,
      });
      if (response.data?.token) {
        login(response.data.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(response.data?.message || 'Password updated successfully.');
    } catch (requestError) {
      setPasswordError(requestError.response?.data?.message || 'Unable to update your password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-page student-module-page">
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> ACCOUNT PREFERENCES</div>
          <h1>My account</h1>
          <p>Review your student profile and manage your portal password.</p>
        </div>
      </div>

      <section className="surface-card student-profile-card">
        <div className="student-profile-top">
          <span className="student-profile-avatar">{initials}</span>
          <div>
            <span className="card-kicker">STUDENT ACCOUNT</span>
            <h2>{displayName}</h2>
            <p>Your verified Learnify profile</p>
          </div>
          <span className="student-account-status"><i /> Active session</span>
        </div>
        <div className="student-profile-fields">
          <div><span><User size={15} /> Full name</span><strong>{displayName}</strong></div>
          <div><span><Mail size={15} /> Email address</span><strong>{displayEmail}</strong></div>
          <div><span><BookOpen size={15} /> Registration number</span><strong>{displayRegNo}</strong></div>
          {profile?.phoneNo && <div><span><Phone size={15} /> Mobile number</span><strong>{profile.phoneNo}</strong></div>}
          {locationText && <div><span><MapPin size={15} /> Location</span><strong>{locationText}</strong></div>}
        </div>
      </section>

      <section className="surface-card course-form-card" style={{ marginTop: '18px' }}>
        <div className="section-card-heading">
          <div>
            <span className="card-kicker">ACCOUNT SECURITY</span>
            <h2>Change password</h2>
            <p>Update your temporary or existing password. Your session stays active automatically.</p>
          </div>
          <span className="student-stat-icon teal"><Lock size={18} /></span>
        </div>
        <form onSubmit={handleChangePassword} className="course-form-grid">
          <label className="form-field full-width">
            <span>Current password</span>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
            />
          </label>
          <label className="form-field">
            <span>New password <small>Min 8 characters</small></span>
            <input
              required
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
            />
          </label>
          <label className="form-field">
            <span>Confirm new password</span>
            <input
              required
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
            />
          </label>
          {passwordError && <div className="form-error full-width">{passwordError}</div>}
          <div className="form-actions full-width">
            <button className="button-primary" type="submit" disabled={saving}>
              {saving ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {saving ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </section>

      <div className="student-account-note" style={{ marginTop: '16px' }}>
        <Shield size={18} />
        <div>
          <strong>Account security tip</strong>
          <p>Never share your password with anyone. Updating your password revokes older login tokens issued to previous sessions.</p>
        </div>
      </div>
    </div>
  );
}
