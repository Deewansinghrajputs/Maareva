import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { adminApi } from '../../lib/api.js'
import LoadingState from '../../components/LoadingState.jsx'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(null)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = async () => { setLoading(true); try { const d = await adminApi.categories(); setCategories(d.categories || []) } catch (e) { setError(e.message) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  const edit = (c) => { setEditing(c._id); setForm({ name: c.name || '', slug: c.slug || '', description: c.description || '', active: c.active !== false }) }
  const close = () => { setForm(null); setEditing(null); setError('') }
  const submit = async (e) => { e.preventDefault(); setBusy(true); setError(''); try { if (editing) await adminApi.updateCategory(editing, form); else await adminApi.createCategory(form); close(); await load() } catch (err) { setError(err.message) } finally { setBusy(false) } }
  const remove = async (c) => { if (!window.confirm(`Delete “${c.name}”? Check for linked products first.`)) return; setError(''); try { await adminApi.deleteCategory(c._id); await load() } catch (e) { setError(e.message) } }
  return <div className="admin-page"><div className="admin-page-heading"><div><span className="eyebrow">Product groups</span><h1>Categories</h1><p>Organize the product categories in your store.</p></div><button className="button button--red" onClick={() => { setEditing(null); setForm({ name: '', slug: '', description: '', active: true }); setError('') }}><Plus size={17} /> Add category</button></div>
    {error && !form && <div className="form-error">{error}</div>}{loading ? <LoadingState /> : <div className="category-admin-grid">{categories.map((c, index) => <article className="category-admin-card" key={c._id}><span className="category-admin-card__number">0{index + 1}</span><span className={`status-badge ${c.active ? 'status-badge--delivered' : 'status-badge--cancelled'}`}>{c.active ? 'Active' : 'Hidden'}</span><h2>{c.name}</h2><p>{c.description || c.slug}</p><div className="category-admin-card__actions"><button className="icon-button" onClick={() => edit(c)} aria-label="Edit category"><Pencil size={16} /></button><button className="icon-button icon-button--danger" onClick={() => remove(c)} aria-label="Delete category"><Trash2 size={16} /></button></div></article>)}{!categories.length && <div className="admin-empty">No categories yet.</div>}</div>}
    {form && <div className="modal-backdrop" onClick={close}><form className="admin-modal admin-modal--narrow" onSubmit={submit} onClick={(e) => e.stopPropagation()}><div className="admin-modal__head"><div><span className="eyebrow">Product group</span><h2>{editing ? 'Edit category' : 'New category'}</h2></div><button type="button" className="icon-button" onClick={close}><X /></button></div>{error && <div className="form-error">{error}</div>}<label className="field"><span>Category name</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label className="field"><span>Slug</span><input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></label><label className="field"><span>English description</span><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><label className="check-field"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Show category</label><div className="admin-modal__actions"><button type="button" className="button button--outline" onClick={close}>Cancel</button><button className="button button--red" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button></div></form></div>}
  </div>
}
