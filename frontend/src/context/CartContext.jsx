import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { catalogApi } from '../lib/api.js'
import { useLocale } from '../i18n/LocaleContext.jsx'

const CartContext = createContext(null)
const STORAGE_KEY = 'maareva-cart-v1'

function readCart() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart)
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(items)), [items])

  const add = useCallback((product, amount) => setItems((current) => {
    const old = current.find((item) => item.productId === product._id)
    const type = product.pricing?.type
    const increment = type === 'kg' ? 500 : 1
    const minimum = type === 'kg' ? 50 : 1
    const step = Math.max(minimum, Number(amount) || increment)
    const stockLimit = product.inventory?.tracked ? Number(product.inventory.quantity) : null
    const max = stockLimit == null ? null : type === 'kg' ? Math.floor(stockLimit / 50) * 50 : stockLimit
    if (!product.inStock || (max != null && max < minimum)) return current
    if (old) return current.map((item) => {
      if (item.productId !== product._id) return item
      return { ...item, pricePaise: product.pricePaise, pricing: product.pricing, inventory: product.inventory, inStock: product.inStock, stockLimit, quantity: Math.min(max ?? Number.MAX_SAFE_INTEGER, item.quantity + step) }
    })
    return [...current, {
      productId: product._id, name: product.name, slug: product.slug, imageUrl: product.imageUrl,
      pricePaise: product.pricePaise, pricing: product.pricing, quantity: Math.min(max ?? Number.MAX_SAFE_INTEGER, step),
      inventory: product.inventory, inStock: product.inStock, stockLimit,
    }]
  }), [])
  const setQuantity = useCallback((productId, quantity) => setItems((current) => {
    const item = current.find((entry) => entry.productId === productId)
    if (!item) return current
    const minimum = item.pricing?.type === 'kg' ? 50 : 1
    const step = item.pricing?.type === 'kg' ? 50 : 1
    const max = item.stockLimit == null ? Number.MAX_SAFE_INTEGER : item.pricing?.type === 'kg' ? Math.floor(item.stockLimit / step) * step : item.stockLimit
    return quantity <= 0 ? current.filter((entry) => entry.productId !== productId)
      : current.map((entry) => entry.productId === productId ? { ...entry, quantity: Math.min(max, Math.max(minimum, Math.round(quantity / step) * step)) } : entry)
  }), [])
  const remove = useCallback((productId) => setItems((current) => current.filter((item) => item.productId !== productId)), [])
  const clear = useCallback(() => setItems([]), [])
  const refreshProduct = useCallback((productId, product) => setItems((current) => current.map((item) => {
    if (item.productId !== productId) return item
    return { ...item, name: product.name, slug: product.slug, imageUrl: product.imageUrl, pricePaise: product.pricePaise, pricing: product.pricing, inventory: product.inventory, inStock: product.inStock, stockLimit: product.inventory?.tracked ? Number(product.inventory.quantity) : null }
  })), [])
  const value = useMemo(() => ({ items, add, setQuantity, remove, clear, refreshProduct, count: items.length }), [items, add, setQuantity, remove, clear, refreshProduct])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)

export function useFreshCart() {
  const { locale, t } = useLocale()
  const cart = useCart()
  const [checkedKey, setCheckedKey] = useState('')
  const [availability, setAvailability] = useState({})
  const cartKey = cart.items.map((item) => `${item.productId}:${item.quantity}`).join('|')
  useEffect(() => {
    let active = true
    const snapshot = cart.items
    setAvailability({})
    if (!snapshot.length) { setCheckedKey(''); return () => { active = false } }
    Promise.all(snapshot.map(async (item) => {
      try {
        const data = await catalogApi.product(item.productId)
        const product = data.product
        cart.refreshProduct(item.productId, product)
        const type = product.pricing?.type
        const rawMax = product.inventory?.tracked ? Number(product.inventory.quantity) : null
        const max = rawMax == null ? null : type === 'kg' ? Math.floor(rawMax / 50) * 50 : rawMax
        if (product.inStock === false || (max != null && max < (type === 'kg' ? 50 : 1))) return [item.productId, { message: t('This product is currently unavailable. Remove it or contact the store.'), max: max ?? 0 }]
        if (max != null && item.quantity > max) return [item.productId, { message: locale === 'hi' ? `केवल ${type === 'kg' ? `${max} ग्राम` : max} उपलब्ध हैं। मात्रा घटाएँ या उत्पाद हटाएँ।` : `Only ${type === 'kg' ? `${max} g` : max} available. Reduce the quantity or remove the product.`, max }]
        return null
      } catch {
        return [item.productId, { message: t('This product is no longer available. Remove it from your cart to continue.'), max: 0 }]
      }
    })).then((results) => {
      if (!active) return
      setAvailability(Object.fromEntries(results.filter(Boolean)))
      setCheckedKey(cartKey)
    }).catch(() => { if (active) setAvailability({}) })
    return () => { active = false }
  }, [cartKey, cart.refreshProduct, locale, t])
  return { refreshing: Boolean(cartKey && checkedKey !== cartKey), availability }
}
