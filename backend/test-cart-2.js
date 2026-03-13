const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const consumer = await prisma.user.findFirst({ where: { role: 'consumer' } });
  const product = await prisma.product.findFirst({
    where: { stock: { gt: 0 } },
    include: { variants: true }
  });

  console.log("Consumer ID:", consumer.id);
  console.log("Product ID:", product.id);

  try {
    let cart = await prisma.cart.findUnique({ where: { userId: consumer.id } });
    if (!cart) cart = await prisma.cart.create({ data: { userId: consumer.id } });

    const item = await prisma.cartItem.create({
      data: { cartId: cart.id, productId: product.id, variantId: product.variants[0]?.id || null, quantity: 1 }
    });
    console.log("Success:", item);
  } catch(e) {
    console.error("Error creating cart item:", e);
  }
}
run();
