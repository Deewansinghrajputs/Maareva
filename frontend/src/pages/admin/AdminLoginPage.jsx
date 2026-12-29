import { ArrowLeft, LockKeyhole } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import { useAdmin } from '../../App.jsx'
import { adminApi } from '../../lib/api.js'

export default function AdminLoginPage() {
  const { admin, setAdmin, checking } = useAdmin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [bootstrapEnabled, setBootstrapEnabled] = useState(false)
  useEffect(() => { adminApi.bootstrapStatus().then((data) => setBootstrapEnabled(Boolean(data.enabled))).catch(() => setBootstrapEnabled(false)) }, [])
  const navigate = useNavigate()
  const location = useLocation()
  if (checking) return <div className="page-loader"><span className="spinner" /></div>
  if (admin) return <Navigate to="/admin" replace />
  const submit = async (e) => { e.preventDefault(); setLoading(true); setError(''); try { const data = await adminApi.login({ email, password }); setAdmin(data.admin); navigate(location.state?.from || '/admin', { replace: true }) } catch (err) { setError(err.message) } finally { setLoading(false) } }
  return <div className="admin-login"><Link to="/" className="back-link"><ArrowLeft size={15} /> Back to Maareva</Link><form className="admin-login__card" onSubmit={submit}><BrandMark /><span className="eyebrow">Admin panel</span><h1>Welcome back</h1><p>Sign in to manage your store.</p><label className="field"><span>Email</span><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label><label className="field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>{error && <div role="alert" className="form-error">{error}</div>}<button className="button button--red button--wide" disabled={loading}><LockKeyhole size={16} />{loading ? 'Signing in…' : 'Secure sign in'}</button><small>Authorized administrators only.</small>{bootstrapEnabled && <Link className="text-link" to="/admin/bootstrap">Set up the first administrator</Link>}</form></div>
}
