import { Save, Settings2, ShieldCheck, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { adminApi } from '../../lib/api.js'
import { money } from '../../lib/format.js'
import LoadingState from '../../components/LoadingState.jsx'

export default function AdminSettings() {
  const [settings, setSettings] = useState(null)
  const [fee, setFee] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => { adminApi.settings().then((d) => { setSettings(d.settings); setWhatsappNumber(d.settings?.whatsappNumber || ''); setFee(d.settings?.deliveryFeePaise == null ? '' : String(d.settings.deliveryFeePaise / 100)) }).catch((e) => setError(e.message)).finally(() => setLoading(false)) }, [])
  const submit = async (e) => { e.preventDefault(); setSaving(true); setError(''); setNotice(''); const cleanNumber = whatsappNumber.replace(/\D/g, ''); if (!/^[1-9]\d{9,14}$/.test(cleanNumber)) { setError('Enter a valid WhatsApp number with country code.'); setSaving(false); return } if (fee === '' || !Number.isFinite(Number(fee)) || Number(fee) < 0) { setError('Enter a valid delivery charge. Enter 0 explicitly if delivery is free.'); setSaving(false); return }
    try { const data = await adminApi.updateSettings({ deliveryFeePaise: Math.round(Number(fee) * 100), whatsappNumber: cleanNumber }); setSettings(data.settings); setFee(String(data.settings.deliveryFeePaise / 100)); setWhatsappNumber(data.settings.whatsappNumber); setNotice('Store settings saved.'); } catch (e2) { setError(e2.message) } finally { setSaving(false) } }
  if (loading) return <LoadingState label="Loading store settings…" />
  return <div className="admin-page"><div className="admin-page-heading"><div><span className="eyebrow">Store details</span><h1>Store settings</h1><p>Set the information needed for orders and customer contact.</p></div></div>{error && <div role="alert" className="form-error">{error}</div>}{notice && <div className="success-note">{notice}</div>}
    <form onSubmit={submit} className="settings-grid"><section className="admin-panel settings-card"><div className="settings-card__heading"><span><Truck /></span><div><h2>Delivery charge</h2><p>This charge is added at checkout.</p></div></div><label className="field"><span>Charge per order (₹)</span><input type="number" min="0" step="0.01" required value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Set a charge" /></label><div className="settings-status"><span className={`status-badge ${settings?.deliveryConfigured ? 'status-badge--delivered' : 'status-badge--pending'}`}>{settings?.deliveryConfigured ? 'Configured' : 'Required'}</span>{settings?.deliveryConfigured && <small>Current charge · {money(settings.deliveryFeePaise)}</small>}</div></section>
      <section className="admin-panel settings-card"><div className="settings-card__heading"><span><Settings2 /></span><div><h2>WhatsApp contact</h2><p>Used for order confirmations and business enquiries.</p></div></div><label className="field"><span>WhatsApp number (with country code)</span><input inputMode="tel" required value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="For example, 91XXXXXXXXXX" /></label><small>A click-to-chat link is created. The customer sends the message in WhatsApp.</small></section>
      <div className="settings-security"><ShieldCheck size={18} /><span>Login, catalogue, and order management are available in the protected admin panel.</span></div><div className="settings-submit"><button className="button button--red" disabled={saving}><Save size={17} /> {saving ? 'Saving…' : 'Save settings'}</button></div></form>
  </div>
}
