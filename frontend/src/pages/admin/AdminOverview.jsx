import { ArrowRight, Boxes, CheckCircle2, CircleDollarSign, Clock3, PackageCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../lib/api.js'
import { money } from '../../lib/format.js'
import LoadingState from '../../components/LoadingState.jsx'

export default function AdminOverview() {
  const [metrics, setMetrics] = useState(null)
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { Promise.all([adminApi.dashboard(), adminApi.orders({ limit: 5 })]).then(([d, o]) => { setMetrics(d.metrics); setOrders(o.orders || []) }).catch((e) => setError(e.message)) }, [])
  if (error) return <div className="inline-error">Dashboard could not be loaded. {error} <button onClick={() => window.location.reload()}>Try again</button></div>
  if (!metrics) return <LoadingState label="Loading dashboard…" />
  const tiles = [
    ['Total products', metrics.totalProducts, <Boxes />, 'In the catalogue'],
    ['Total orders', metrics.totalOrders, <PackageCheck />, 'Received so far'],
    ['Pending', metrics.pendingOrders, <Clock3 />, 'Needs attention'],
    ['Confirmed', metrics.confirmedOrders, <CheckCircle2 />, 'Confirmed orders'],
    ['Delivered', metrics.deliveredOrders, <CheckCircle2 />, 'Delivered orders'],
    ['Total sales', money(metrics.totalSalesPaise), <CircleDollarSign />, 'Paid orders only'],
  ]
  return <div className="admin-dashboard"><div className="admin-page-heading"><div><span className="eyebrow">Store overview</span><h1>Welcome, <em>माँ रेखा</em></h1><p>A quick look at your store.</p></div><Link className="button button--red" to="/admin/orders">View orders <ArrowRight size={16} /></Link></div>
    <div className="metric-grid">{tiles.map(([label, value, icon, note]) => <article className="metric-card" key={label}><span className="metric-card__icon">{icon}</span><span className="metric-card__label">{label}</span><strong>{value}</strong><small>{note}</small></article>)}</div>
    <section className="admin-panel"><div className="admin-panel__heading"><div><span className="eyebrow">Recent activity</span><h2>Latest orders</h2></div><Link to="/admin/orders" className="text-link">View all <ArrowRight size={15} /></Link></div>{orders.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order number</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{orders.map((o) => <tr key={o._id || o.id}><td><Link to={`/admin/orders?order=${o._id || o.id}`}>{o.orderId}</Link></td><td>{o.customer?.fullName}</td><td>{new Date(o.createdAt).toLocaleDateString('en-IN')}</td><td>{money(o.totalPaise)}</td><td><span className={`status-badge status-badge--${String(o.status).toLowerCase()}`}>{o.status}</span></td></tr>)}</tbody></table></div> : <p className="admin-empty">No orders have been received yet.</p>}</section>
  </div>
}
