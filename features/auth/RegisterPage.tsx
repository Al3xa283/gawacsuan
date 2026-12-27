import { useState, type FormEvent } from 'react';
import { authService } from '../../services/authService';

interface RegisterPageProps {
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export function RegisterPage({ onSuccess, onSwitchToLogin }: RegisterPageProps) {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await authService.register({ name, studentId, email, password });
      if (data.session) onSuccess();
      else setError('Account created. Confirm it from your CSU email, then log in.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '40px auto', padding: 24 }}>
      <h1 style={{ textAlign: 'center', marginBottom: 4 }}>Create Account</h1>
      <p style={{ textAlign: 'center', color: '#666', marginBottom: 24 }}>
        Join the CSU Commission & Service Exchange
      </p>

      <p style={{ fontSize: 12, color: '#666' }}>Student project for testing. Do not reuse your real CSU email password.</p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Full Name
          <input
            type="text"
            placeholder="Juan Dela Cruz"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
          />
        </label>

        <label>
          Student ID
          <input
            type="text"
            placeholder="261-00001"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            required
            style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
          />
        </label>

        <label>
          CSU Email
          <input
            type="email"
            placeholder="name@carsu.edu.ph"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
            style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
          />
        </label>

        {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{ padding: 12, background: '#111', color: '#fff', border: 'none', cursor: 'pointer' }}
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 16 }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          style={{ background: 'none', border: 'none', color: '#0b57d0', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Log In
        </button>
      </p>
    </div>
  );
}