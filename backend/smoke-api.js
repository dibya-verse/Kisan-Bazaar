/* eslint-disable no-console */
const BASE = process.env.API_BASE_URL || 'http://localhost:3000/api/v1';

async function parse(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

async function request(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  return { status: res.status, body: await parse(res) };
}

function assertOk(name, condition, details) {
  if (!condition) {
    console.error(`FAIL: ${name}`);
    if (details) console.error(JSON.stringify(details, null, 2));
    process.exitCode = 1;
    return;
  }
  console.log(`PASS: ${name}`);
}

async function login(email, password) {
  return request('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

async function main() {
  console.log(`Smoke testing API: ${BASE}`);

  const consumerLogin = await login('consumer@kisanbazaar.com', 'password123');
  assertOk('consumer login', consumerLogin.status === 200 && consumerLogin.body?.success, consumerLogin);
  const consumerToken = consumerLogin.body?.data?.token;

  const farmerLogin = await login('farmer@kisanbazaar.com', 'password123');
  const farmerReverify =
    farmerLogin.status === 403 && farmerLogin.body?.error?.code === 'REVERIFICATION_REQUIRED';
  if (farmerReverify) {
    console.log('WARN: farmer seed user requires OTP reverification, skipping farmer-only smoke checks');
  } else {
    assertOk('farmer login', farmerLogin.status === 200 && farmerLogin.body?.success, farmerLogin);
  }
  const farmerToken = farmerLogin.body?.data?.token;

  const products = await request('/products?limit=5');
  const productList = products.body?.data || [];
  assertOk('products list', products.status === 200 && Array.isArray(productList), products);

  const firstInStock = productList.find((p) => p?.isActive && Number(p?.stock) > 0);
  assertOk('at least one in-stock product', !!firstInStock, productList.map((p) => ({ id: p.id, stock: p.stock, isActive: p.isActive })));

  if (consumerToken && firstInStock) {
    const auth = { authorization: `Bearer ${consumerToken}` };

    const cartGet = await request('/cart', { headers: auth });
    assertOk('cart get', cartGet.status === 200 && cartGet.body?.success, cartGet);

    const cartAdd = await request('/cart/items', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...auth },
      body: JSON.stringify({ productId: firstInStock.id, quantity: 1 }),
    });
    assertOk('cart add item', cartAdd.status === 201 && cartAdd.body?.success, cartAdd);

    const slots = await request('/orders/slots', { headers: auth });
    assertOk('order slots', slots.status === 200 && slots.body?.success, slots);

    const createOrder = await request('/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...auth },
      body: JSON.stringify({}),
    });
    assertOk('create order', createOrder.status === 201 && createOrder.body?.success, createOrder);

    const orders = await request('/orders?limit=5', { headers: auth });
    assertOk('consumer order list', orders.status === 200 && Array.isArray(orders.body?.data), orders);
  }

  if (farmerToken) {
    const farmerProducts = await request('/products?my=true&limit=5', {
      headers: { authorization: `Bearer ${farmerToken}` },
    });
    assertOk('farmer own products', farmerProducts.status === 200 && Array.isArray(farmerProducts.body?.data), farmerProducts);
  } else if (!farmerReverify) {
    // If farmer login failed for an unexpected reason, mark as failure.
    process.exitCode = 1;
  }

  if (!process.exitCode) {
    console.log('ALL SMOKE CHECKS PASSED');
  }
}

main().catch((err) => {
  console.error('Smoke test crashed');
  console.error(err);
  process.exit(1);
});
