/**
 * Builds printable invoice HTML from order data and opens print dialog.
 * @param {Object} order - Order object from API (with items, appliedCoupon, user)
 */
export function printOrderInvoice(order) {
  if (!order || !order.id) return;
  const date = order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const orderId = String(order.id).slice(-8).toUpperCase();
  const items = (order.items || []).map((i) => {
    const name = i.product?.name || 'Item';
    const qty = i.quantity || 0;
    const price = (i.price ?? 0) * qty;
    return `<tr><td>${name}</td><td>${qty}</td><td>₹${(i.price ?? 0).toFixed(2)}</td><td>₹${price.toFixed(2)}</td></tr>`;
  }).join('');
  const subtotal = (order.items || []).reduce((s, i) => s + (i.price ?? 0) * (i.quantity ?? 0), 0);
  const total = order.total ?? subtotal;
  const discount = subtotal > total ? (subtotal - total) : 0;
  const customer = order.user ? `${order.user.firstName || ''} ${order.user.lastName || ''}`.trim() || order.user.email : '—';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Invoice #${orderId} - KisanBazaar</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 600px; margin: 24px auto; padding: 16px; color: #1a1a1a; }
    h1 { color: #166534; font-size: 1.5rem; margin-bottom: 4px; }
    .meta { color: #666; font-size: 0.875rem; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
    th { background: #f3f4f6; font-weight: 600; }
    .total-row { font-weight: 700; font-size: 1.1rem; }
    .discount { color: #15803d; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>KisanBazaar — Invoice</h1>
  <p class="meta">Order #${orderId} · ${date}</p>
  <p><strong>Customer:</strong> ${customer}</p>
  <table>
    <thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
    <tbody>${items}</tbody>
  </table>
  ${discount > 0 ? `<p class="discount">Discount: -₹${discount.toFixed(2)}</p>` : ''}
  <p class="total-row">Total: ₹${typeof total === 'number' ? total.toFixed(2) : total}</p>
  <p class="meta" style="margin-top: 24px;">Thank you for shopping with KisanBazaar.</p>
</body>
</html>`;

  const w = window.open('', '_blank');
  if (!w) {
    console.warn('Popup blocked; cannot open invoice');
    return;
  }
  w.document.write(html);
  w.document.close();
  w.focus();
  w.onload = () => {
    w.print();
    w.onafterprint = () => w.close();
  };
}
