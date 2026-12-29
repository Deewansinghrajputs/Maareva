import { normalizePhone } from './normalize.js';

function internationalNumber(value) {
  const digits = normalizePhone(value);
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function createWhatsAppUrl(order, settings) {
  const items = order.items.map((item, index) => {
    let quantity;
    if (item.unit === 'g') quantity = item.quantity >= 1000 && item.quantity % 1000 === 0 ? `${item.quantity / 1000} kg` : `${item.quantity} grams`;
    else if (item.unit === 'packet') quantity = `${item.quantity} packet${item.quantity === 1 ? '' : 's'}`;
    else quantity = `${item.quantity} × 200 grams`;
    return `${index + 1}. ${item.productName}\n   Quantity: ${quantity}\n   Price: ₹${(item.lineTotalPaise / 100).toFixed(2)}`;
  });
  const { customer } = order;
  const address = customer.address;
  const completeAddress = [address.houseStreetArea, address.landmark, address.city, address.state, address.pincode, address.completeAddress].filter(Boolean).join(', ');
  const text = [
    'New Order - Maareva',
    '',
    `Order ID: ${order.orderId}`,
    '',
    'Customer Details:',
    `Name: ${customer.fullName}`,
    `Phone: ${customer.mobile}`,
    `Address: ${completeAddress}`,
    '',
    'Order Items:',
    ...items,
    '',
    `Subtotal: ₹${(order.subtotalPaise / 100).toFixed(2)}`,
    `Delivery: ₹${(order.deliveryFeePaise / 100).toFixed(2)}`,
    `Total: ₹${(order.totalPaise / 100).toFixed(2)}`,
    ...(customer.notes ? ['', `Customer notes: ${customer.notes}`] : []),
    '',
    'Please confirm this order.',
  ].join('\n');
  const number = internationalNumber(settings.whatsappNumber);
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

