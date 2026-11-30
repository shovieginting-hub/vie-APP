import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, LogOut, Volume2 } from 'lucide-react';
import { speakEnglish } from '../services/speechService';
import { updateProfilePreferences } from '../services/vieFirestore';
import type { UserProfile } from '../types/vie';

interface SettingsViewProps {
  profile: UserProfile;
  onBackHome: () => void;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onBackHome,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [audioSpeed, setAudioSpeed] = useState<'normal' | 'slow'>(profile.audioSpeed);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(profile.soundEffectsEnabled);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = displayName.trim();
    if (!clean) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      await updateProfilePreferences(profile.uid, {
        displayName: clean.slice(0, 40),
        audioSpeed,
        soundEffectsEnabled,
      });
      setSavedMsg('Your settings have been saved to the cloud!');
    } catch {
      setErrorMsg('Could not save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-white text-sm font-extrabold text-sky-700 hover:bg-sky-50 shadow-sm mb-3 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Settings</h1>
        <p className="text-sm font-medium text-slate-600">
          V.I.E – ENGLISH LEARNING FOR KIDS · Update your explorer name, voice speed, and sound preferences.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-[2.25rem] shadow-[0_18px_46px_rgba(14,165,233,0.12)] p-6 sm:p-8 space-y-6"
      >
        {savedMsg && (
          <div className="p-4 rounded-2xl bg-emerald-100 text-emerald-900 text-sm font-extrabold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-100 text-red-800 text-sm font-extrabold">
            {errorMsg}
          </div>
        )}

        <div>
          <label htmlFor="settings-name" className="block text-sm font-extrabold text-slate-800 mb-2">
            Explorer Display Name
          </label>
          <input
            id="settings-name"
            type="text"
            maxLength={40}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-sky-50/70 border-2 border-sky-200 text-sm font-bold focus:outline-none focus:bg-white focus:border-sky-500"
          />
        </div>

        <div className="space-y-3">
          <div className="text-sm font-extrabold text-slate-800">Listening Audio Speed</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAudioSpeed('normal')}
              className={`p-4 rounded-3xl text-left transition-all ${
                audioSpeed === 'normal'
                  ? 'bg-sky-50 ring-4 ring-sky-400 text-sky-950'
                  : 'bg-slate-50 text-slate-700 hover:bg-sky-50/50'
              }`}
            >
              <div className="font-extrabold text-sm">Normal Speed</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">Natural classroom pace</div>
            </button>

            <button
              type="button"
              onClick={() => setAudioSpeed('slow')}
              className={`p-4 rounded-3xl text-left transition-all ${
                audioSpeed === 'slow'
                  ? 'bg-sky-50 ring-4 ring-sky-400 text-sky-950'
                  : 'bg-slate-50 text-slate-700 hover:bg-sky-50/50'
              }`}
            >
              <div className="font-extrabold text-sm">Slow &amp; Clear</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">Extra clear pronunciation</div>
            </button>
          </div>
          <button
            type="button"
            onClick={() => void speakEnglish('Hello! Welcome to V.I.E, English Learning for Kids!', audioSpeed)}
            className="px-4 py-2 rounded-2xl bg-sky-100 hover:bg-sky-200 text-xs font-extrabold text-sky-800 inline-flex items-center gap-1.5 transition-colors"
          >
            <Volume2 className="w-4 h-4" />
            <span>Test Audio Speed</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-3 border-t border-sky-100">
          <div>
            <div className="text-sm font-extrabold text-slate-800">Celebration Sound Effects</div>
            <div className="text-xs font-medium text-slate-500">
              Play cheerful chimes when answering exercises
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundEffectsEnabled}
            onClick={() => setSoundEffectsEnabled((prev) => !prev)}
            className={`w-14 h-8 rounded-full transition-colors p-1 ${
              soundEffectsEnabled ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                soundEffectsEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sky-100">
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-extrabold text-sm transition-colors inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm shadow-[0_4px_0_#0284C7] active:translate-y-0.5 transition-all disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
