import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, AlertCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { API_BASE } from '../config';

export default function LoginScreen({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/dashboard/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch {
      setError(`Cannot connect to Seatbae backend server (${API_BASE}).`);
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemoSuperAdmin = () => {
    setEmail('superadmin@seatbae.com');
    setPassword('Admin@123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(229,9,20,0.08) 0%, transparent 70%)'
        }}
      />

      <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex p-1.5 rounded-full bg-white border border-slate-200 shadow-md">
            <img
              src="/seatbae-logo.svg"
              alt="Seatbae"
              className="w-16 h-16 rounded-full"
            />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 font-heading tracking-tight">
              Seatbae Operations Portal
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Sign in with your assigned theatre or Super Admin account
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-slate-700 font-bold block mb-1.5">Email Address</label>
            <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-300 focus-within:border-[#E50914] focus-within:bg-white rounded-xl px-3.5 py-3 transition-colors">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@theatre.com"
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none font-medium"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="text-slate-700 font-bold block mb-1.5">Password</label>
            <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-300 focus-within:border-[#E50914] focus-within:bg-white rounded-xl px-3.5 py-3 transition-colors">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 active:scale-[0.99] text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isLoading ? 'Signing In...' : 'Sign In to Dashboard'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3 text-[11px]">
          <div className="text-slate-500">
            <span className="block font-bold text-slate-700">Default Super Admin</span>
            <span className="font-mono text-slate-500">superadmin@seatbae.com / Admin@123</span>
          </div>
          <button
            type="button"
            onClick={fillDemoSuperAdmin}
            className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 font-extrabold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            <span>Fill</span>
          </button>
        </div>
      </div>
    </div>
  );
}
