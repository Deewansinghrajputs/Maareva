import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { messages } from './messages.js'
import { customerMessagesHi } from './customerMessages.js'

const LocaleContext = createContext(null)
const STORAGE_KEY = 'maareva-locale'

export function LocaleProvider({ children }) {
  const [locale, setLocale] = useState(() => localStorage.getItem(STORAGE_KEY) === 'hi' ? 'hi' : 'en')
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, locale)
    document.documentElement.lang = locale
  }, [locale])
  const value = useMemo(() => ({ locale, setLocale, categoryName: (category) => {
    if (!category) return ''
    if (locale !== 'hi') return category.nameEn || category.name || ''
    const slugNames = { 'papad-other-products': 'पापड़ एवं अन्य उत्पाद', 'achar-chutney': 'अचार एवं चटनी', 'vrat-special-atta': 'व्रत विशेष आटा' }
    return category.nameHi || slugNames[category.slug] || category.name || ''
  }, t: (english) => {
    if (locale === 'hi') {
      const apiErrors = { 'Product is out of stock.': 'उत्पाद स्टॉक में नहीं है।', 'Insufficient stock.': 'पर्याप्त स्टॉक उपलब्ध नहीं है।', 'Order could not be found.': 'ऑर्डर नहीं मिला।', 'Invalid order details.': 'ऑर्डर विवरण सही नहीं हैं।', 'Delivery charges are not configured.': 'डिलीवरी शुल्क सेट नहीं किए गए हैं।', 'Unauthorized': 'अनधिकृत अनुरोध', 'Network Error': 'नेटवर्क से जुड़ने में समस्या हुई।' }
      if (apiErrors[english]) return apiErrors[english]
      const categories = { 'papad-other-products': 'पापड़ एवं अन्य उत्पाद', 'achar-chutney': 'अचार एवं चटनी', 'vrat-special-atta': 'व्रत विशेष आटा' }
      if (categories[english]) return categories[english]
    }
    return messages[locale]?.[english] || (locale === 'hi' ? customerMessagesHi[english] : null) || english
  }, tError: (error) => {
    const fallback = 'Something went wrong. Please try again.'
    if (locale !== 'hi') return error?.message || fallback
    const translations = {
      PRODUCT_NOT_FOUND: 'उत्पाद नहीं मिला।', OUT_OF_STOCK: 'उत्पाद स्टॉक में नहीं है।', INSUFFICIENT_STOCK: 'पर्याप्त स्टॉक उपलब्ध नहीं है।',
      INVALID_QUANTITY: 'चुनी गई मात्रा मान्य नहीं है। मात्रा जाँचकर फिर कोशिश करें।', PRODUCT_UNAVAILABLE: 'यह उत्पाद अभी उपलब्ध नहीं है।',
      DUPLICATE_ORDER_ITEM: 'ऑर्डर में एक उत्पाद एक से अधिक बार जोड़ा गया है। कार्ट जाँचें।', INVALID_TOTAL: 'ऑर्डर की कुल राशि की पुष्टि नहीं हो सकी। कृपया फिर कोशिश करें।',
      IDEMPOTENCY_KEY_REUSED: 'यह ऑर्डर अनुरोध पहले ही उपयोग किया जा चुका है। पेज रीफ़्रेश करके फिर कोशिश करें।',
      TRANSACTIONS_REQUIRED: 'ऑर्डर सेवा अभी उपलब्ध नहीं है। कृपया व्यवसाय से संपर्क करें।',
      ORDER_NOT_FOUND: 'ऑर्डर नहीं मिला। दिए गए विवरण जाँचें।', INVALID_ORDER_DETAILS: 'ऑर्डर नंबर और मोबाइल नंबर मेल नहीं खाते।',
      DELIVERY_NOT_CONFIGURED: 'डिलीवरी शुल्क अभी सेट नहीं किए गए हैं। कृपया व्यवसाय से संपर्क करें।',
      RATE_LIMITED: 'बहुत अधिक प्रयास हुए हैं। थोड़ी देर बाद फिर कोशिश करें।', VALIDATION_ERROR: 'दर्ज की गई जानकारी जाँचें और फिर कोशिश करें।',
      NETWORK_ERROR: 'सर्वर से कनेक्ट नहीं हो सका। अपना इंटरनेट कनेक्शन जाँचें।', INTERNAL_ERROR: 'सेवा में समस्या आई। कृपया थोड़ी देर बाद फिर कोशिश करें।',
      'This product is currently unavailable. Remove it or contact the store.': 'यह उत्पाद अभी उपलब्ध नहीं है। इसे हटाएँ या स्टोर से संपर्क करें।',
      'This product is no longer available. Remove it from your cart to continue.': 'यह उत्पाद अब उपलब्ध नहीं है। आगे बढ़ने के लिए इसे कार्ट से हटाएँ।',
      'Something went wrong. Please try again.': 'कुछ समस्या हुई। कृपया फिर कोशिश करें.',
      'Network Error': 'सर्वर से कनेक्ट नहीं हो सका। अपना इंटरनेट कनेक्शन जाँचें.',
    }
    return translations[error?.code] || translations[error?.message] || (error?.status >= 500 ? translations.INTERNAL_ERROR : error?.status >= 400 ? 'दर्ज की गई जानकारी जाँचें और फिर कोशिश करें।' : error?.message || fallback)
  } }), [locale])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('useLocale must be used within LocaleProvider')
  return context
}
