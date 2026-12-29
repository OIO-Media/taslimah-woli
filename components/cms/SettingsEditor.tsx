'use client';

import React, { useState } from 'react';
import { SiteWideCMS, PageSEO } from '@/lib/cms-types';
import { getStoredSession } from '@/lib/cms-client';
import { Globe, Search, Shield, RefreshCw, Lock, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';

interface SettingsEditorProps {
  settings: SiteWideCMS;
  onChange: (settings: SiteWideCMS) => void;
  onResetDefaults?: () => void;
}

export const SettingsEditor: React.FC<SettingsEditorProps> = ({
  settings,
  onChange,
  onResetDefaults,
}) => {
  const [activeSeoTab, setActiveSeoTab] = useState<keyof SiteWideCMS['seo']>('home');

  // Change Password card state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const session = getStoredSession();

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!session?.token || !session?.user?.username) {
      setPwError('No active session found. Please sign in again.');
      return;
    }
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch('/api/cms/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          action: 'change-password',
          username: session.user.username,
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setPwError(data.error || 'Failed to update password.');
      } else {
        setPwSuccess(data.message || 'Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setPwError('Network error while updating password.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleUpdateNav = (key: keyof SiteWideCMS['navLabels'], value: string) => {
    onChange({
      ...settings,
      navLabels: {
        ...settings.navLabels,
        [key]: value,
      },
    });
  };

  const handleUpdateSeo = (page: keyof SiteWideCMS['seo'], field: keyof PageSEO, value: string) => {
    onChange({
      ...settings,
      seo: {
        ...settings.seo,
        [page]: {
          ...settings.seo[page],
          [field]: value,
        },
      },
    });
  };

  const seoPages: { id: keyof SiteWideCMS['seo']; label: string; path: string }[] = [
    { id: 'home', label: 'Homepage', path: '/' },
    { id: 'stories', label: 'Stories / Work', path: '/stories' },
    { id: 'assignments', label: 'Assignments', path: '/assignments' },
    { id: 'about', label: 'About', path: '/about' },
    { id: 'journals', label: 'Journals', path: '/journals' },
    { id: 'prints', label: 'Prints Catalog', path: '/prints' },
    { id: 'contact', label: 'Contact', path: '/contact' },
  ];

  return (
    <div className="space-y-12">
      {/* SECTION 1: BRAND IDENTITY & NAVIGATION LABELS */}
      <section className="bg-white border border-[#caccca] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-[#caccca] pb-4">
          <h3 className="font-serif-luxury text-xl sm:text-2xl text-[#18191b] uppercase tracking-wide">
            Brand Identity &amp; Navigation Menu
          </h3>
          <p className="font-sans-clean text-xs text-[#8c8e90] mt-1">
            Wordmark logo, header navigation menu labels, and footer copyright text.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b] mb-1.5">
              Brand Wordmark
            </label>
            <input
              type="text"
              value={settings.brandName}
              onChange={(e) => onChange({ ...settings, brandName: e.target.value })}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
            />
          </div>
          <div>
            <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b] mb-1.5">
              Brand Tagline / Practice
            </label>
            <input
              type="text"
              value={settings.brandSubtitle}
              onChange={(e) => onChange({ ...settings, brandSubtitle: e.target.value })}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
            />
          </div>
        </div>

        {/* Navigation Labels */}
        <div className="pt-4 border-t border-[#caccca] space-y-4">
          <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b]">
            Header Navigation Menu Labels
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {(Object.keys(settings.navLabels) as (keyof SiteWideCMS['navLabels'])[]).map((key) => (
              <div key={key}>
                <span className="block text-[10px] font-sans-clean uppercase tracking-wider text-[#8c8e90] mb-1">
                  /{key}
                </span>
                <input
                  type="text"
                  value={settings.navLabels[key]}
                  onChange={(e) => handleUpdateNav(key, e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-lg border border-[#caccca] bg-[#fafafa] focus:bg-white text-[#18191b] font-medium"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Footer Text */}
        <div className="pt-4 border-t border-[#caccca]">
          <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b] mb-1.5">
            Footer Copyright &amp; Colophon Text
          </label>
          <input
            type="text"
            value={settings.footerText}
            onChange={(e) => onChange({ ...settings, footerText: e.target.value })}
            className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
          />
        </div>
      </section>

      {/* SECTION 2: SEO META TITLES & DESCRIPTIONS */}
      <section className="bg-white border border-[#caccca] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-[#caccca] pb-4">
          <h3 className="font-serif-luxury text-xl sm:text-2xl text-[#18191b] uppercase tracking-wide">
            SEO Meta Tags &amp; Search Visibility
          </h3>
          <p className="font-sans-clean text-xs text-[#8c8e90] mt-1">
            Customize search engine titles and descriptions for each public page.
          </p>
        </div>

        {/* Tabs for pages */}
        <div className="flex flex-wrap gap-2 pb-2 border-b border-[#caccca]">
          {seoPages.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => setActiveSeoTab(page.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-sans-clean transition-colors ${
                activeSeoTab === page.id
                  ? 'bg-[#18191b] text-white font-medium'
                  : 'bg-[#fafafa] text-[#3e4143] hover:bg-[#e4e5e5]'
              }`}
            >
              {page.label}
            </button>
          ))}
        </div>

        {/* Active SEO page editor */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b]">
                Meta Title Tag ({activeSeoTab})
              </label>
              <span className="text-[11px] font-mono text-[#8c8e90]">
                {settings.seo[activeSeoTab]?.title.length || 0} / 65 chars
              </span>
            </div>
            <input
              type="text"
              value={settings.seo[activeSeoTab]?.title || ''}
              onChange={(e) => handleUpdateSeo(activeSeoTab, 'title', e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b]">
                Meta Description Tag
              </label>
              <span className="text-[11px] font-mono text-[#8c8e90]">
                {settings.seo[activeSeoTab]?.description.length || 0} / 160 chars
              </span>
            </div>
            <textarea
              rows={3}
              value={settings.seo[activeSeoTab]?.description || ''}
              onChange={(e) => handleUpdateSeo(activeSeoTab, 'description', e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b] leading-relaxed"
            />
          </div>

          {/* Search Result Snippet Preview */}
          <div className="p-4 bg-[#f7f8f8] rounded-xl border border-[#caccca] space-y-1">
            <span className="text-[10px] font-sans-clean uppercase tracking-wider text-[#8c8e90] block mb-1">
              Google Search Result Snippet Preview
            </span>
            <p className="text-blue-700 text-sm font-medium hover:underline truncate">
              {settings.seo[activeSeoTab]?.title || 'Taslimah Woli'}
            </p>
            <p className="text-emerald-800 text-[11px] truncate">
              https://www.taslimahwoli.com{activeSeoTab === 'home' ? '' : `/${activeSeoTab}`}
            </p>
            <p className="text-[#3e4143] text-xs line-clamp-2">
              {settings.seo[activeSeoTab]?.description || 'Documentary photography and spatial research.'}
            </p>
          </div>
        </div>
      </section>

      {/* Account Security: Change Password */}
      <section className="bg-white border border-[#caccca] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex items-start justify-between gap-4 border-b border-[#eeefef] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#18191b] text-[#eeefef] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif-luxury text-lg text-[#18191b] uppercase tracking-wider">
                Account Security &amp; Password
              </h3>
              <p className="font-sans-clean text-xs text-[#8c8e90]">
                Update your CMS login password directly without signing out.
                {session?.user?.email ? ` Signed in as ${session.user.username} (${session.user.email}).` : ''}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
          {pwError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-sans-clean flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}

          {pwSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-sans-clean flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b] mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                autoComplete="current-password"
                className="w-full text-xs pl-3.5 pr-10 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c8e90] hover:text-[#18191b]"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b] mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
                  className="w-full text-xs pl-3.5 pr-10 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c8e90] hover:text-[#18191b]"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-sans-clean font-semibold uppercase tracking-wider text-[#18191b] mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  className="w-full text-xs pl-3.5 pr-10 py-2.5 rounded-lg border border-[#caccca] bg-white text-[#18191b] focus:outline-none focus:border-[#18191b]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c8e90] hover:text-[#18191b]"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={pwLoading}
            className="px-5 py-2.5 bg-[#18191b] hover:bg-[#3e4143] disabled:opacity-50 text-[#eeefef] rounded-lg text-xs font-sans-clean font-semibold uppercase tracking-wider transition-colors"
          >
            {pwLoading ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* System Factory Defaults Reset */}
      {onResetDefaults && (
        <section className="bg-red-50/50 border border-red-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-serif-luxury text-base text-red-900 uppercase">
              Factory Content Reset
            </h4>
            <p className="font-sans-clean text-xs text-red-700 mt-0.5">
              Reset all site content back to initial verified brand questionnaire defaults.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-sans-clean font-medium transition-colors self-start sm:self-auto"
          >
            Reset to Defaults
          </button>
        </section>
      )}
    </div>
  );
};
