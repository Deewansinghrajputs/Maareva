export const money = (paise = 0) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
}).format((Number(paise) || 0) / 100)

export function quantityLabel(quantity, pricingType, locale = 'en') {
  const n = Number(quantity) || 0
  if (pricingType === 'kg') return n >= 1000 && n % 1000 === 0 ? `${n / 1000} kg` : `${n} g`
  if (pricingType === 'packet') return `${n} ${locale === 'hi' ? 'पैकेट' : n === 1 ? 'packet' : 'packets'}`
  return locale === 'hi' ? `${n} पैक (प्रत्येक 200 ग्राम)` : `${n} ${n === 1 ? 'pack' : 'packs'} (200 g each)`
}

export function productUnitLabel(product, locale = 'en') {
  const type = product?.pricing?.type
  if (type === 'kg') return locale === 'hi' ? 'प्रति किलो' : 'per kg'
  if (type === 'packet') return locale === 'hi' ? 'प्रति पैकेट' : 'per packet'
  if (type === 'pack_200g') return locale === 'hi' ? 'प्रति 200 ग्राम पैक' : 'per 200 g pack'
  return product?.pricing?.unitLabel || ''
}

export function unitLabel(unit, locale = 'en') {
  if (locale !== 'hi') return unit || ''
  return ({ kg: 'किलो', g: 'ग्राम', packet: 'पैकेट', pack_200g: '200 ग्राम पैक', 'per kg': 'प्रति किलो', 'per packet': 'प्रति पैकेट', 'per 200 g pack': 'प्रति 200 ग्राम पैक' })[unit] || unit || ''
}

export function quantityForUnit(qty, pricingType) {
  if (pricingType === 'kg') return { amount: Number(qty), unit: 'g' }
  if (pricingType === 'packet') return { amount: Number(qty), unit: 'packet' }
  return { amount: Number(qty), unit: 'pack_200g' }
}

export function describeQuantity(quantity, unit, locale = 'en') {
  if (unit === 'g' || unit === 'kg') return quantityLabel(unit === 'kg' ? quantity * 1000 : quantity, 'kg', locale)
  return quantityLabel(quantity, unit === 'packet' ? 'packet' : 'pack_200g', locale)
}
