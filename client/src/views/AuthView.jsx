import React, { useState } from 'react';
import { Target, Lock, Mail, User, ShieldCheck } from 'lucide-react';
import { API_URL } from '../App';

export default function AuthView({ setToken }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 animate-fade-in" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center rotate-3 shadow-lg" style={{ background: 'var(--accent-gradient)' }}>
            <Target className="w-8 h-8 -rotate-3" style={{ color: 'var(--bg-primary)' }} />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight" style={{ color: 'var(--accent)' }}>
          Expensio
        </h2>
        <p className="mt-2 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          {isLogin ? 'Welcome back! Sign in to your account.' : 'Join to start tracking your expenses smarter.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 animate-slide-up">
        <div className="card py-8 px-4 sm:px-10 border-0">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label className="block text-sm font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Name</label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5" style={{ color: 'var(--text-muted)' }} />
                  </div>
                  <input
                    type="text" required={!isLogin}
                    value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="input-field pl-10 border border-transparent"
                    placeholder="John Doe"
                    style={{ background: 'var(--bg-tertiary)' }}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Email address</label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5" style={{ color: 'var(--text-muted)' }} />
                </div>
                <input
                  type="email" required
                  value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="input-field pl-10 border border-transparent"
                  placeholder="you@example.com"
                  style={{ background: 'var(--bg-tertiary)' }}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Password</label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5" style={{ color: 'var(--text-muted)' }} />
                </div>
                <input
                  type="password" required minLength="6"
                  value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })}
                  className="input-field pl-10 border border-transparent"
                  placeholder="••••••••"
                  style={{ background: 'var(--bg-tertiary)' }}
                />
              </div>
            </div>

            {error && (
              <div className="border rounded-xl p-3 flex items-start text-sm" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'var(--danger)', color: 'var(--danger)' }}>
                <ShieldCheck className="w-5 h-5 mr-2 shrink-0" />
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex justify-center w-full"
              >
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </form>

          <div className="mt-8 text-center border-t pt-6" style={{ borderColor: 'var(--border)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
              <button
                type="button"
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="font-bold hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                {isLogin ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
