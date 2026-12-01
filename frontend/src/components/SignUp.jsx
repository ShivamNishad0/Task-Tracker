import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { authAPI } from '../api/client';

const INITIAL_FORM = { name: '', email: '', phone: '', password: '' };

const SignUp = ({ onSwitchMode }) => {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      await authAPI.register(formData);
      setMessage({
        text: 'Account created! You can now sign in.',
        type: 'success',
      });
      setFormData(INITIAL_FORM);
    } catch (error) {
      setMessage({
        text:
          error.response?.data?.message ||
          'Registration failed. Please check your details.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-violet-50/70 to-fuchsia-50/70 px-4 py-8 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-violet-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-fuchsia-300/25 blur-3xl" />

      <div className="relative w-full max-w-md bg-white/90 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/70 border border-white p-7 sm:p-9 animate-slideUp">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-500 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-violet-500/25">
            <UserPlus className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Create account
          </h1>
          <p className="text-slate-500 text-sm mt-1.5">
            Start organizing your tasks with AI assistance
          </p>
        </div>

        {message.text && (
          <div
            className={`flex items-start gap-2.5 p-3.5 rounded-xl text-sm mb-5 border ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Full Name
            </label>
            <div className="flex items-center gap-2.5 bg-slate-50/80 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-500 transition-all">
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                name="name"
                placeholder="Shivam Nishad"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full bg-transparent focus:outline-none text-sm text-slate-800 placeholder:text-slate-400"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Email Address
            </label>
            <div className="flex items-center gap-2.5 bg-slate-50/80 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-500 transition-all">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full bg-transparent focus:outline-none text-sm text-slate-800 placeholder:text-slate-400"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Phone Number
            </label>
            <div className="flex items-center gap-2.5 bg-slate-50/80 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-500 transition-all">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="tel"
                name="phone"
                placeholder="+91 9876543210"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="w-full bg-transparent focus:outline-none text-sm text-slate-800 placeholder:text-slate-400"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Password
            </label>
            <div className="flex items-center gap-2.5 bg-slate-50/80 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-500 transition-all">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Minimum 8 characters"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="w-full bg-transparent focus:outline-none text-sm text-slate-800 placeholder:text-slate-400"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-violet-600 transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white text-sm font-semibold py-3 rounded-xl shadow-md shadow-violet-500/25 hover:shadow-lg hover:shadow-violet-500/30 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              'Creating account...'
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Sign Up
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-5 leading-relaxed">
          By signing up, you agree to our{' '}
          <Link
            to="/privacy-policy"
            className="text-violet-600 hover:underline font-medium"
          >
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link
            to="/terms-of-service"
            className="text-violet-600 hover:underline font-medium"
          >
            Terms of Service
          </Link>
          .
        </p>

        <p className="text-center text-sm text-slate-600 mt-4">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchMode}
            className="text-violet-600 hover:text-violet-700 font-semibold hover:underline transition-colors"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
};

export default SignUp;
