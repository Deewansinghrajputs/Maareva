import { ArrowLeft, KeyRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import { useAdmin } from '../../App.jsx'
import { adminApi } from '../../lib/api.js'

export default function AdminBootstrapPage() {
  const { setAdmin } = useAdmin()
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', token: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => { adminApi.bootstrapStatus().then((data) => setEnabled(Boolean(data.enabled))).catch((e) => { setEnabled(false); setError(e.message) }) }, [])
  const update = (key) => (e) => setForm((v) => ({ ...v, [key]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return }
    setLoading(true)
    try { const data = await adminApi.bootstrap({ name: form.name.trim(), email: form.email.trim(), password: form.password, confirmPassword: form.confirmPassword }, form.token); setAdmin(data.admin); setForm({ name: '', email: '', password: '', confirmPassword: '', token: '' }); navigate('/admin', { replace: true }) }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  return <div className="admin-login"><Link to="/admin/login" className="back-link"><ArrowLeft size={15} /> Back to sign in</Link><form className="admin-login__card" onSubmit={submit}><BrandMark /><span className="eyebrow">Initial admin setup</span><h1>Create administrator</h1><p>This one-time setup is available only while the server allows bootstrap.</p>
    {enabled === null ? <p>Checking setup availability…</p> : enabled ? <><label className="field"><span>Name</span><input autoComplete="name" required value={form.name} onChange={update('name')} /></label><label className="field"><span>Email</span><input type="email" autoComplete="username" required value={form.email} onChange={update('email')} /></label><label className="field"><span>Password</span><input type="password" autoComplete="new-password" minLength={12} required value={form.password} onChange={update('password')} /><small>Use 12 or more characters.</small></label><label className="field"><span>Confirm password</span><input type="password" autoComplete="new-password" minLength={12} required value={form.confirmPassword} onChange={update('confirmPassword')} /></label><label className="field"><span>Bootstrap token</span><input type="password" autoComplete="off" required value={form.token} onChange={update('token')} /></label>{error && <div role="alert" className="form-error">{error}</div>}<button className="button button--red button--wide" disabled={loading}><KeyRound size={16} />{loading ? 'Creating administrator…' : 'Create administrator'}</button><small>The token is kept only in this form and is never saved.</small></> : <><p>Initial setup is closed. Ask an existing administrator to create an account.</p>{error && <div role="alert" className="form-error">{error}</div>}</>}
  </form></div>
}
