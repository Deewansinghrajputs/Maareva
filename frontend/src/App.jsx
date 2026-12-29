import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { adminApi } from './lib/api.js'
import SiteLayout from './components/SiteLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import ShopPage from './pages/ShopPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import CartPage from './pages/CartPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import ConfirmationPage from './pages/ConfirmationPage.jsx'
import TrackPage from './pages/TrackPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminOverview from './pages/admin/AdminOverview.jsx'
import AdminProducts from './pages/admin/AdminProducts.jsx'
import AdminCategories from './pages/admin/AdminCategories.jsx'
import AdminOrders from './pages/admin/AdminOrders.jsx'
import AdminCustomers from './pages/admin/AdminCustomers.jsx'
import AdminSettings from './pages/admin/AdminSettings.jsx'
import AdminBootstrapPage from './pages/admin/AdminBootstrapPage.jsx'

const AuthContext = createContext(null)
export const useAdmin = () => useContext(AuthContext)

function AdminProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [checking, setChecking] = useState(true)
  useEffect(() => { adminApi.me().then((data) => setAdmin(data.admin)).catch(() => setAdmin(null)).finally(() => setChecking(false)) }, [])
  return <AuthContext.Provider value={{ admin, setAdmin, checking }}>{children}</AuthContext.Provider>
}

function ProtectedAdmin() {
  const { admin, checking } = useAdmin()
  const location = useLocation()
  if (checking) return <div className="page-loader"><span className="spinner" /> Opening admin panel…</div>
  return admin ? <AdminLayout /> : <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
}

function NotFound() { return <section className="empty-state"><span className="empty-state__seal">404</span><h1>Page not found</h1><p>This page may have moved.</p><a className="button button--red" href="/">Return home</a></section> }

export default function App() {
  return <AdminProvider><Routes>
    <Route element={<SiteLayout />}>
      <Route index element={<HomePage />} />
      <Route path="shop" element={<ShopPage />} />
      <Route path="product/:slug" element={<ProductPage />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="order-confirmation/:orderId" element={<ConfirmationPage />} />
      <Route path="track" element={<TrackPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="*" element={<NotFound />} />
    </Route>
    <Route path="admin/login" element={<AdminLoginPage />} />
    <Route path="admin/bootstrap" element={<AdminBootstrapPage />} />
    <Route path="admin" element={<ProtectedAdmin />}>
      <Route index element={<AdminOverview />} />
      <Route path="products" element={<AdminProducts />} />
      <Route path="categories" element={<AdminCategories />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="customers" element={<AdminCustomers />} />
      <Route path="settings" element={<AdminSettings />} />
    </Route>
  </Routes></AdminProvider>
}
