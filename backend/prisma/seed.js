const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("password123", 10);

  const categories = [
    { name: "Vegetables", slug: "vegetables", description: "Fresh vegetables" },
    { name: "Fruits", slug: "fruits", description: "Seasonal fruits" },
    {
      name: "Grains & Pulses",
      slug: "grains-pulses",
      description: "Grains and pulses",
    },
    { name: "Dairy", slug: "dairy", description: "Dairy products" },
    {
      name: "Organic & Natural",
      slug: "organic-natural",
      description: "Organic produce",
    },
    {
      name: "Herbs & Spices",
      slug: "herbs-spices",
      description: "Herbs and spices",
    },
    {
      name: "Dry Fruits",
      slug: "dry-fruits",
      description: "Dry fruits and nuts",
    },
    { name: "Oilseeds", slug: "oilseeds", description: "Oilseeds" },
    {
      name: "Poultry & Eggs",
      slug: "poultry-eggs",
      description: "Poultry and eggs",
    },
    { name: "Flowers", slug: "flowers", description: "Fresh flowers" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  const farmer = await prisma.user.upsert({
    where: { email: "farmer@kisanbazaar.com" },
    update: {},
    create: {
      email: "farmer@kisanbazaar.com",
      password: hashedPassword,
      role: "farmer",
      firstName: "Ramesh",
      lastName: "Patil",
      phone: "+919876543210",
      location: "Nashik, Maharashtra",
    },
  });

  const consumer = await prisma.user.upsert({
    where: { email: "consumer@kisanbazaar.com" },
    update: {},
    create: {
      email: "consumer@kisanbazaar.com",
      password: hashedPassword,
      role: "consumer",
      firstName: "Priya",
      lastName: "Sharma",
      phone: "+919876543211",
      location: "Pune, Maharashtra",
    },
  });

  const delivery = await prisma.user.upsert({
    where: { email: "delivery@kisanbazaar.com" },
    update: {},
    create: {
      email: "delivery@kisanbazaar.com",
      password: hashedPassword,
      role: "delivery",
      firstName: "Amit",
      lastName: "Virk",
      phone: "+919876543212",
      location: "Pune, Maharashtra",
    },
  });

  const veg = await prisma.category.findUnique({
    where: { slug: "vegetables" },
  });
  const fruits = await prisma.category.findUnique({
    where: { slug: "fruits" },
  });

  const products = [
    {
      name: "Sun-Ripened Tomatoes",
      description: "Plump, farm-fresh tomatoes perfect for salads.",
      categoryId: veg.id,
      farmerId: farmer.id,
      price: 32,
      unit: "kg",
      stock: 120,
      location: "Nashik",
      imageUrl:
        "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Crisp Baby Spinach",
      description: "Tender baby spinach leaves, washed and ready.",
      categoryId: veg.id,
      farmerId: farmer.id,
      price: 45,
      unit: "bunch",
      stock: 0,
      location: "Nashik",
      imageUrl:
        "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Golden Sweet Corn",
      description: "Buttery and sweet corn on the cob.",
      categoryId: veg.id,
      farmerId: farmer.id,
      price: 20,
      unit: "piece",
      stock: 45,
      location: "Nashik",
      imageUrl:
        "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Red Onions",
      description: "Strong, crunchy red onions for daily cooking.",
      categoryId: veg.id,
      farmerId: farmer.id,
      price: 25,
      unit: "kg",
      stock: 200,
      location: "Nashik",
      imageUrl:
        "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Alphonso Mango",
      description: "The legendary Devgad Alphonso. Sweet and buttery.",
      categoryId: fruits.id,
      farmerId: farmer.id,
      price: 120,
      unit: "dozen",
      stock: 0,
      location: "Ratnagiri",
      imageUrl:
        "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Royal Gala Apples",
      description: "Crisp and sweet apples from Himachal.",
      categoryId: fruits.id,
      farmerId: farmer.id,
      price: 180,
      unit: "kg",
      stock: 65,
      location: "Shimla",
      imageUrl:
        "https://images.unsplash.com/photo-1560806887-1e4cd0b6bcd6?auto=format&fit=crop&w=400&q=80",
    },
  ];

  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    for (const p of products) {
      const created = await prisma.product.create({ data: p });
      if (p.name === "Sun-Ripened Tomatoes") {
        await prisma.productVariant.createMany({
          data: [
            { productId: created.id, unit: "500gm", price: 18, stock: 50 },
            { productId: created.id, unit: "1kg", price: 32, stock: 40 },
            { productId: created.id, unit: "5kg", price: 150, stock: 20 },
          ],
        });
      } else if (p.name === "Red Onions") {
        await prisma.productVariant.createMany({
          data: [
            { productId: created.id, unit: "1kg", price: 25, stock: 100 },
            { productId: created.id, unit: "5kg", price: 110, stock: 50 },
          ],
        });
      }
    }
  }

  const now = new Date();
  const later = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await prisma.coupon.upsert({
    where: { code: "SAVE10" },
    update: {},
    create: {
      code: "SAVE10",
      type: "percentage",
      value: 10,
      minOrderAmount: 100,
      maxUses: 100,
      validFrom: now,
      validTo: later,
      isActive: true,
    },
  });
  await prisma.coupon.upsert({
    where: { code: "FLAT50" },
    update: {},
    create: {
      code: "FLAT50",
      type: "fixed_amount",
      value: 50,
      minOrderAmount: 200,
      maxUses: 50,
      validFrom: now,
      validTo: later,
      isActive: true,
    },
  });

  console.log(
    "Seed completed: categories, farmer, consumer, products, coupons.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
