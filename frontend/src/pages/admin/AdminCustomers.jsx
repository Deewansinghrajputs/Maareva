import { Search, UserRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../lib/api.js'
import LoadingState from '../../components/LoadingState.jsx'

export default function AdminCustomers() {
  const [orders, setOrders] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { adminApi.orders({ limit: 100 }).then((d) => setOrders(d.orders || [])).catch((e) => setError(e.message)).finally(() => setLoading(false)) }, [])
  const customers = useMemo(() => {
    const map = new Map()
    for (const order of orders) {
      const customer = order.customer || {}
      const phone = customer.mobile || customer.mobileNumber
      if (!phone) continue
      const existing = map.get(phone) || { phone, name: customer.fullName || 'Customer', count: 0, lastOrder: order.createdAt }
      existing.count += 1
      if (new Date(order.createdAt) > new Date(existing.lastOrder)) existing.lastOrder = order.createdAt
      map.set(phone, existing)
    }
    return [...map.values()].filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => new Date(b.lastOrder) - new Date(a.lastOrder))
  }, [orders, search])
  return <div className="admin-page"><div className="admin-page-heading"><div><span className="eyebrow">Admin only</span><h1>Customers</h1><p>Customer details and activity from order records.</p></div><span className="admin-page-heading__date">{customers.length} customers</span></div>{error && <div className="form-error">{error}</div>}<div className="admin-toolbar"><label className="search-box"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or mobile" /></label></div>
    {loading ? <LoadingState /> : <section className="admin-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Customer</th><th>Mobile</th><th>Orders</th><th>Latest order</th><th></th></tr></thead><tbody>{customers.map((c) => <tr key={c.phone}><td><div className="admin-product-cell"><span className="customer-avatar"><UserRound size={16} /></span><b>{c.name}</b></div></td><td><a href={`tel:${c.phone}`}>{c.phone}</a></td><td>{c.count}</td><td>{new Date(c.lastOrder).toLocaleDateString('en-IN')}</td><td><Link className="table-link" to={`/admin/orders?search=${encodeURIComponent(c.phone)}`}>View orders</Link></td></tr>)}</tbody></table>{!customers.length && <p className="admin-empty">No customers found in orders yet.</p>}</div></section>}
  </div>
}
