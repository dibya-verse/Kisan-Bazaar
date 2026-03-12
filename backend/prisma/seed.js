const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  const categories = [
    { name: 'Vegetables', slug: 'vegetables', description: 'Fresh vegetables' },
    { name: 'Fruits', slug: 'fruits', description: 'Seasonal fruits' },
    { name: 'Grains & Pulses', slug: 'grains-pulses', description: 'Grains and pulses' },
    { name: 'Dairy', slug: 'dairy', description: 'Dairy products' },
    { name: 'Organic & Natural', slug: 'organic-natural', description: 'Organic produce' },
    { name: 'Herbs & Spices', slug: 'herbs-spices', description: 'Herbs and spices' },
    { name: 'Dry Fruits', slug: 'dry-fruits', description: 'Dry fruits and nuts' },
    { name: 'Oilseeds', slug: 'oilseeds', description: 'Oilseeds' },
    { name: 'Poultry & Eggs', slug: 'poultry-eggs', description: 'Poultry and eggs' },
    { name: 'Flowers', slug: 'flowers', description: 'Fresh flowers' },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  const farmer = await prisma.user.upsert({
    where: { email: 'farmer@kisanbazaar.com' },
    update: {},
    create: {
      email: 'farmer@kisanbazaar.com',
      password: hashedPassword,
      role: 'farmer',
      firstName: 'Ramesh',
      lastName: 'Patil',
      phone: '+919876543210',
      location: 'Nashik, Maharashtra',
    },
  });

  const consumer = await prisma.user.upsert({
    where: { email: 'consumer@kisanbazaar.com' },
    update: {},
    create: {
      email: 'consumer@kisanbazaar.com',
      password: hashedPassword,
      role: 'consumer',
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '+919876543211',
      location: 'Pune, Maharashtra',
    },
  });

  const veg = await prisma.category.findUnique({ where: { slug: 'vegetables' } });
  const fruits = await prisma.category.findUnique({ where: { slug: 'fruits' } });

  const products = [
    { name: 'Fresh Tomatoes', description: 'Farm fresh tomatoes', categoryId: veg.id, farmerId: farmer.id, price: 28, unit: 'kg', stock: 48, location: 'Nashik' },
    { name: 'Organic Spinach', description: 'Organic spinach bunch', categoryId: veg.id, farmerId: farmer.id, price: 35, unit: 'bunch', stock: 22, location: 'Nashik' },
    { name: 'Sweet Corn', description: 'Fresh sweet corn', categoryId: veg.id, farmerId: farmer.id, price: 15, unit: 'piece', stock: 8, location: 'Nashik' },
    { name: 'Onions', description: 'Fresh onions', categoryId: veg.id, farmerId: farmer.id, price: 22, unit: 'kg', stock: 0, location: 'Nashik' },
    { name: 'Alphonso Mango', description: 'Devgad Alphonso', categoryId: fruits.id, farmerId: farmer.id, price: 120, unit: 'dozen', stock: 30, location: 'Ratnagiri' },
  ];

  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    await prisma.product.createMany({
      data: products,
    });
  }

  const now = new Date();
  const later = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await prisma.coupon.upsert({
    where: { code: 'SAVE10' },
    update: {},
    create: {
      code: 'SAVE10',
      type: 'percentage',
      value: 10,
      minOrderAmount: 100,
      maxUses: 100,
      validFrom: now,
      validTo: later,
      isActive: true,
    },
  });
  await prisma.coupon.upsert({
    where: { code: 'FLAT50' },
    update: {},
    create: {
      code: 'FLAT50',
      type: 'fixed_amount',
      value: 50,
      minOrderAmount: 200,
      maxUses: 50,
      validFrom: now,
      validTo: later,
      isActive: true,
    },
  });

  console.log('Seed completed: categories, farmer, consumer, products, coupons.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
