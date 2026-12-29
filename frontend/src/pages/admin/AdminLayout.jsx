import { BadgeIndianRupee, Boxes, ChartNoAxesCombined, ChevronLeft, ClipboardList, ContactRound, LayoutDashboard, LogOut, Settings2, Tags } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAdmin } from '../../App.jsx'
import { adminApi } from '../../lib/api.js'
import BrandMark from '../../components/BrandMark.jsx'

const nav = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard />, end: true },
  { to: '/admin/products', label: 'Products', icon: <Boxes /> },
  { to: '/admin/categories', label: 'Categories', icon: <Tags /> },
  { to: '/admin/orders', label: 'Orders', icon: <ClipboardList /> },
  { to: '/admin/customers', label: 'Customers', icon: <ContactRound /> },
  { to: '/admin/settings', label: 'Store settings', icon: <Settings2 /> },
]

export default function AdminLayout() {
  const { admin, setAdmin } = useAdmin()
  const navigate = useNavigate()
  const logout = async () => { try { await adminApi.logout() } catch {} setAdmin(null); navigate('/admin/login', { replace: true }) }
  return <div className="admin-shell"><aside className="admin-sidebar"><NavLink to="/" className="admin-brand"><BrandMark compact /><span><b>माँ रेखा</b><small>Store management</small></span></NavLink><div className="admin-nav-label">Menu</div><nav>{nav.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>{item.icon}<span>{item.label}</span>{item.to === '/admin/orders' && <ChevronLeft className="admin-nav-link__chevron" size={15} />}</NavLink>)}</nav><div className="admin-sidebar__bottom"><div className="admin-user"><span className="admin-user__avatar">{admin?.email?.[0]?.toUpperCase() || 'म'}</span><div><b>{admin?.email || 'Admin'}</b><small>Authorized account</small></div></div><button className="admin-logout" onClick={logout}><LogOut size={16} /> Log out</button></div></aside>
    <div className="admin-main"><header className="admin-topbar"><div><span>माँ रेखा अचार एवं पापड़</span><small> / Admin panel</small></div><a href="/" target="_blank" rel="noreferrer">View store <BadgeIndianRupee size={15} /></a></header><main className="admin-content"><Outlet /></main></div></div>
}
