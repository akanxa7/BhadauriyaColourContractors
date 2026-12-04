import { useCallback, useEffect, useState } from 'react';

type Enquiry = { id: string; createdAt: string; name: string; email: string; message: string };
type View = 'loading' | 'login' | 'ready';

const jsonHeaders = { 'Content-Type': 'application/json' };

export default function Admin() {
  const [view, setView] = useState<View>('loading');
  const [items, setItems] = useState<Enquiry[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/enquiries');
    if (res.status === 401) {
      setView('login');
      return;
    }
    const data = await res.json();
    setItems(data.items ?? []);
    setView('ready');
  }, []);

  useEffect(() => {
    document.title = 'Admin | Bhadauriya Colour Contractors';
    load().catch(() => setView('login'));
  }, [load]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        setPassword('');
        await load();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Login failed.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST', headers: jsonHeaders });
    setItems([]);
    setView('login');
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    const res = await fetch(`/api/admin/enquiries?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.status === 401) return setView('login');
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== id));
  };

  if (view === 'loading') {
    return <div className="min-h-screen flex items-center justify-center text-gray-600">Loading...</div>;
  }

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <form onSubmit={login} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-sm space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">Admin login</h1>
          <input
            className="w-full px-4 py-3 border border-gray-300 rounded-lg"
            placeholder="Username"
            autoComplete="username"
            maxLength={100}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg"
            placeholder="Password"
            autoComplete="current-password"
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white py-3 rounded-lg font-semibold"
          >
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    );
  }

  // All values below are rendered as plain text by React, so submitted content is escaped (no XSS).
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Enquiries ({items.length})</h1>
          <button onClick={logout} className="text-sm text-gray-700 underline">Log out</button>
        </div>
        {items.length === 0 && <p className="text-gray-600">No enquiries yet.</p>}
        <ul className="space-y-4">
          {items.map((i) => (
            <li key={i.id} className="bg-white p-5 rounded-xl shadow">
              <div className="flex justify-between gap-4">
                <div>
                  <p className="font-semibold text-gray-900">{i.name}</p>
                  <p className="text-sm text-gray-600">{i.email}</p>
                </div>
                <p className="text-xs text-gray-500">{new Date(i.createdAt).toLocaleString()}</p>
              </div>
              <p className="mt-3 text-gray-800 whitespace-pre-wrap break-words">{i.message}</p>
              <button onClick={() => remove(i.id)} className="mt-3 text-sm text-red-600 underline">Delete</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
