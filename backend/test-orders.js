const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    const deliveryUser = await prisma.user.findFirst({ where: { role: 'delivery' } });
    const order = await prisma.order.findFirst({
        where: { status: 'pending' },
        include: { items: true }
    });
    
    console.log("Delivery ID:", deliveryUser?.id);
    console.log("Target Order ID:", order?.id);
  } catch(e) { console.error(e) }
}
run();
