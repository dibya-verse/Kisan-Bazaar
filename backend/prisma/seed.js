const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

// Farmer-direct catalog: Vegetables, Fruits, Grains & Pulses, Dairy, Organic & Natural, Herbs & Spices.
// Local image paths (run: node backend/scripts/download-seed-images.js to fetch files)
const UPLOAD_PREFIX = "/upload";
const FARMER_DIRECT_SLUGS = ["vegetables", "fruits", "grains-pulses", "dairy", "organic-natural", "herbs-spices"];
const CATEGORY_IMAGES = {
  vegetables: `${UPLOAD_PREFIX}/categories/vegetables.jpg`,
  fruits: `${UPLOAD_PREFIX}/categories/fruits.jpg`,
  "grains-pulses": `${UPLOAD_PREFIX}/categories/grains-pulses.jpg`,
  dairy: `${UPLOAD_PREFIX}/categories/dairy.jpg`,
  "organic-natural": `${UPLOAD_PREFIX}/categories/organic-natural.jpg`,
  "herbs-spices": `${UPLOAD_PREFIX}/categories/herbs-spices.jpg`,
};

// Products per category (15+ each). imageUrl in data unused; seed uses local path per category.
const PRODUCTS_BY_CATEGORY = {
  vegetables: [
    { name: "Sun-Ripened Tomatoes", description: "Plump, farm-fresh tomatoes.", price: 32, unit: "kg", stock: 120, imageUrl: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=400&q=80" },
    { name: "Crisp Baby Spinach", description: "Tender baby spinach, washed.", price: 45, unit: "bunch", stock: 80, imageUrl: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&q=80" },
    { name: "Golden Sweet Corn", description: "Buttery sweet corn on the cob.", price: 20, unit: "piece", stock: 45, imageUrl: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400&q=80" },
    { name: "Red Onions", description: "Strong, crunchy red onions.", price: 25, unit: "kg", stock: 200, imageUrl: "https://images.unsplash.com/photo-1508747703725-719777637510?w=400&q=80" },
    { name: "Fresh Green Peas", description: "Sweet green peas, shelled.", price: 60, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80" },
    { name: "Tender French Beans", description: "Crisp French beans.", price: 55, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=400&q=80" },
    { name: "Bottle Gourd", description: "Fresh lauki for sabzi.", price: 30, unit: "kg", stock: 90, imageUrl: "https://images.unsplash.com/photo-1592150621744-aca64f48394a?w=400&q=80" },
    { name: "Brinjal Purple", description: "Glossy purple brinjal.", price: 40, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=400&q=80" },
    { name: "Cauliflower Fresh", description: "White, tight florets.", price: 35, unit: "piece", stock: 40, imageUrl: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&q=80" },
    { name: "Cabbage Green", description: "Firm green cabbage.", price: 22, unit: "kg", stock: 85, imageUrl: "https://images.unsplash.com/photo-1580201092675-a0a6a6cafbb1?w=400&q=80" },
    { name: "Carrot Orange", description: "Sweet, crunchy carrots.", price: 50, unit: "kg", stock: 100, imageUrl: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&q=80" },
    { name: "Cucumber", description: "Cool, hydrating cucumber.", price: 28, unit: "kg", stock: 75, imageUrl: "https://images.unsplash.com/photo-1604977042946-1ee40ec9d1e6?w=400&q=80" },
    { name: "Potato Fresh", description: "Multi-use potatoes.", price: 24, unit: "kg", stock: 150, imageUrl: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&q=80" },
    { name: "Lady Finger", description: "Tender bhindi.", price: 48, unit: "kg", stock: 55, imageUrl: "https://images.unsplash.com/photo-1592150621744-aca64f48394a?w=400&q=80" },
    { name: "Pumpkin", description: "Sweet pumpkin for curry.", price: 26, unit: "kg", stock: 65, imageUrl: "https://images.unsplash.com/photo-1570586437264-ab629fcfb221?w=400&q=80" },
    { name: "Radish White", description: "Crunchy mooli.", price: 30, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=400&q=80" },
    { name: "Bell Pepper Green", description: "Capsicum green.", price: 90, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400&q=80" },
    { name: "Bell Pepper Red", description: "Sweet red capsicum.", price: 120, unit: "kg", stock: 30, imageUrl: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400&q=80" },
    { name: "Broccoli", description: "Fresh green broccoli.", price: 70, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400&q=80" },
    { name: "Garlic Bulb", description: "Fresh garlic bulbs.", price: 180, unit: "kg", stock: 80, imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=400&q=80" },
    { name: "Ginger Fresh", description: "Aromatic ginger.", price: 140, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&q=80" },
  ],
  fruits: [
    { name: "Alphonso Mango", description: "Devgad Alphonso, sweet.", price: 120, unit: "dozen", stock: 40, imageUrl: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&q=80" },
    { name: "Royal Gala Apples", description: "Crisp apples from Himachal.", price: 180, unit: "kg", stock: 65, imageUrl: "https://images.unsplash.com/photo-1560806887-1e4cd0b6bcd6?w=400&q=80" },
    { name: "Banana Robusta", description: "Ripe yellow bananas.", price: 50, unit: "dozen", stock: 100, imageUrl: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&q=80" },
    { name: "Pomegranate", description: "Ruby arils.", price: 140, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1546173159-315724a31696?w=400&q=80" },
    { name: "Watermelon", description: "Sweet, juicy melon.", price: 25, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1589984662646-e7b2e4962f18?w=400&q=80" },
    { name: "Muskmelon", description: "Aromatic muskmelon.", price: 40, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1621584727382-f7c75a1f7b24?w=400&q=80" },
    { name: "Papaya", description: "Ripe papaya.", price: 45, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&q=80" },
    { name: "Sapota Chikoo", description: "Sweet chikoo.", price: 60, unit: "kg", stock: 55, imageUrl: "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&q=80" },
    { name: "Guava", description: "Fresh pink guava.", price: 55, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1588778074334-3a2ec845b0e2?w=400&q=80" },
    { name: "Orange Nagpur", description: "Juicy Nagpur oranges.", price: 70, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1547514701-42782101795e?w=400&q=80" },
    { name: "Grapes Black", description: "Seedless black grapes.", price: 100, unit: "kg", stock: 30, imageUrl: "https://images.unsplash.com/photo-1596363505729-2f2a696a0373?w=400&q=80" },
    { name: "Grapes Green", description: "Seedless green grapes.", price: 95, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1596363505729-2f2a696a0373?w=400&q=80" },
    { name: "Pineapple", description: "Sweet golden pineapple.", price: 50, unit: "piece", stock: 25, imageUrl: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=400&q=80" },
    { name: "Lychee", description: "Fresh lychee.", price: 130, unit: "kg", stock: 20, imageUrl: "https://images.unsplash.com/photo-1592924357228-91a4daadcfe8?w=400&q=80" },
    { name: "Strawberry", description: "Fresh strawberries.", price: 250, unit: "box", stock: 40, imageUrl: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400&q=80" },
    { name: "Kiwi", description: "Green kiwifruit.", price: 200, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1585059895524-72359e06133a?w=400&q=80" },
    { name: "Pear", description: "Juicy pears.", price: 150, unit: "kg", stock: 30, imageUrl: "https://images.unsplash.com/photo-1564594985645-44225ba4b3c2?w=400&q=80" },
    { name: "Plum", description: "Sweet plums.", price: 120, unit: "kg", stock: 28, imageUrl: "https://images.unsplash.com/photo-1590856029823-27d2a1e5c34e?w=400&q=80" },
    { name: "Cherry", description: "Fresh cherries.", price: 400, unit: "kg", stock: 15, imageUrl: "https://images.unsplash.com/photo-1528821128474-27f963b062bf?w=400&q=80" },
    { name: "Custard Apple", description: "Sitaphal.", price: 90, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&q=80" },
    { name: "Dragon Fruit", description: "Pitaya, pink.", price: 180, unit: "kg", stock: 20 },
  ],
  "grains-pulses": [
    { name: "Basmati Rice", description: "Aged basmati.", price: 120, unit: "kg", stock: 200, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Brown Rice", description: "Unpolished brown rice.", price: 80, unit: "kg", stock: 100, imageUrl: "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400&q=80" },
    { name: "Toor Dal", description: "Split pigeon pea.", price: 130, unit: "kg", stock: 150, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
    { name: "Moong Dal", description: "Split green gram.", price: 110, unit: "kg", stock: 120, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
    { name: "Chana Dal", description: "Split Bengal gram.", price: 95, unit: "kg", stock: 130, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
    { name: "Urad Dal", description: "Split black gram.", price: 140, unit: "kg", stock: 90, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
    { name: "Masoor Dal", description: "Red lentils.", price: 100, unit: "kg", stock: 80, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
    { name: "Rajma", description: "Kidney beans.", price: 115, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Kabuli Chana", description: "White chickpeas.", price: 90, unit: "kg", stock: 110, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Wheat Atta", description: "Whole wheat flour.", price: 45, unit: "kg", stock: 180, imageUrl: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020a?w=400&q=80" },
    { name: "Jowar", description: "Sorghum grain.", price: 35, unit: "kg", stock: 95, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Bajra", description: "Pearl millet.", price: 32, unit: "kg", stock: 85, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Ragi Flour", description: "Finger millet flour.", price: 55, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020a?w=400&q=80" },
    { name: "Quinoa", description: "White quinoa.", price: 350, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=400&q=80" },
    { name: "Oats", description: "Rolled oats.", price: 90, unit: "kg", stock: 75, imageUrl: "https://images.unsplash.com/photo-1517673132405-a56a62b18ddb?w=400&q=80" },
    { name: "Barley", description: "Pearl barley.", price: 65, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Sabudana", description: "Sago pearls.", price: 85, unit: "kg", stock: 55, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Poha", description: "Flattened rice.", price: 50, unit: "kg", stock: 90, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Black Chana", description: "Whole black gram.", price: 105, unit: "kg", stock: 65, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Green Moong", description: "Whole green gram.", price: 98, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Masoor Whole", description: "Whole red lentils.", price: 88, unit: "kg", stock: 58, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
  ],
  dairy: [
    { name: "Fresh Cow Milk", description: "Full cream, daily delivery.", price: 56, unit: "litre", stock: 100, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Buffalo Milk", description: "Rich buffalo milk.", price: 65, unit: "litre", stock: 60, imageUrl: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80" },
    { name: "Curd", description: "Fresh dahi.", price: 45, unit: "500gm", stock: 80, imageUrl: "https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&q=80" },
    { name: "Paneer", description: "Fresh cottage cheese.", price: 280, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&q=80" },
    { name: "Ghee", description: "Pure cow ghee.", price: 550, unit: "litre", stock: 50, imageUrl: "https://images.unsplash.com/photo-1608797178972-0d3483985a2d?w=400&q=80" },
    { name: "Butter", description: "Fresh white butter.", price: 450, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1589985270826-4b7bb135bcb7?w=400&q=80" },
    { name: "Cheese Block", description: "Cheddar block.", price: 420, unit: "kg", stock: 30, imageUrl: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&q=80" },
    { name: "Lassi", description: "Sweet lassi.", price: 40, unit: "500ml", stock: 70, imageUrl: "https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&q=80" },
    { name: "Buttermilk", description: "Chaas.", price: 30, unit: "litre", stock: 55, imageUrl: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80" },
    { name: "Cream", description: "Fresh cream.", price: 180, unit: "200ml", stock: 35, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Milk Powder", description: "Full cream milk powder.", price: 380, unit: "kg", stock: 42, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Condensed Milk", description: "Sweetened condensed.", price: 95, unit: "tin", stock: 65, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Flavoured Milk", description: "Chocolate/kesar.", price: 35, unit: "200ml", stock: 90, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Probiotic Curd", description: "Live culture dahi.", price: 55, unit: "400gm", stock: 48, imageUrl: "https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&q=80" },
    { name: "Mozzarella", description: "Pizza cheese.", price: 520, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&q=80" },
    { name: "Cottage Cheese Block", description: "Paneer block 200gm.", price: 60, unit: "200gm", stock: 75, imageUrl: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&q=80" },
    { name: "Skim Milk", description: "Low fat milk.", price: 52, unit: "litre", stock: 50, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Malai", description: "Fresh malai.", price: 120, unit: "200gm", stock: 38, imageUrl: "https://images.unsplash.com/photo-1608797178972-0d3483985a2d?w=400&q=80" },
    { name: "Whey Protein", description: "Natural whey.", price: 800, unit: "500gm", stock: 20, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80" },
    { name: "Kulfi Mix", description: "Traditional kulfi base.", price: 150, unit: "pack", stock: 33, imageUrl: "https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&q=80" },
    { name: "Shrikhand", description: "Sweet shrikhand.", price: 180, unit: "500gm", stock: 28, imageUrl: "https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&q=80" },
  ],
  "organic-natural": [
    { name: "Organic Tomatoes", description: "Certified organic.", price: 65, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=400&q=80" },
    { name: "Organic Spinach", description: "No pesticides.", price: 95, unit: "bunch", stock: 40, imageUrl: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&q=80" },
    { name: "Organic Carrots", description: "Farm organic.", price: 100, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&q=80" },
    { name: "Organic Potatoes", description: "Chemical-free.", price: 55, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&q=80" },
    { name: "Organic Onions", description: "Natural onions.", price: 50, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1508747703725-719777637510?w=400&q=80" },
    { name: "Organic Green Beans", description: "Organic French beans.", price: 120, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=400&q=80" },
    { name: "Organic Broccoli", description: "Fresh organic.", price: 140, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400&q=80" },
    { name: "Organic Apples", description: "Himachal organic.", price: 250, unit: "kg", stock: 30, imageUrl: "https://images.unsplash.com/photo-1560806887-1e4cd0b6bcd6?w=400&q=80" },
    { name: "Organic Bananas", description: "Organic bananas.", price: 90, unit: "dozen", stock: 55, imageUrl: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&q=80" },
    { name: "Organic Rice", description: "Unpolished organic.", price: 180, unit: "kg", stock: 80, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Organic Dal", description: "Organic toor dal.", price: 220, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&q=80" },
    { name: "Organic Honey", description: "Raw forest honey.", price: 450, unit: "500gm", stock: 40, imageUrl: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&q=80" },
    { name: "Organic Jaggery", description: "Pure gur.", price: 95, unit: "kg", stock: 65, imageUrl: "https://images.unsplash.com/photo-1608797178972-0d3483985a2d?w=400&q=80" },
    { name: "Organic Flour", description: "Whole wheat atta.", price: 85, unit: "kg", stock: 75, imageUrl: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020a?w=400&q=80" },
    { name: "Organic Mustard Oil", description: "Cold pressed.", price: 280, unit: "litre", stock: 35, imageUrl: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80" },
    { name: "Organic Turmeric", description: "Pure haldi.", price: 380, unit: "kg", stock: 42, imageUrl: "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&q=80" },
    { name: "Organic Green Tea", description: "Leaf green tea.", price: 520, unit: "250gm", stock: 28, imageUrl: "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400&q=80" },
    { name: "Organic Millets", description: "Mixed millets.", price: 120, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
    { name: "Organic Coconut Oil", description: "Virgin coconut.", price: 350, unit: "500ml", stock: 38, imageUrl: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80" },
    { name: "Organic Peanuts", description: "Raw peanuts.", price: 140, unit: "kg", stock: 55, imageUrl: "https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=400&q=80" },
    { name: "Organic Amaranth", description: "Rajgira.", price: 95, unit: "kg", stock: 32, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80" },
  ],
  "herbs-spices": [
    { name: "Coriander Leaves", description: "Fresh dhania.", price: 25, unit: "bunch", stock: 100, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Mint Leaves", description: "Pudina.", price: 30, unit: "bunch", stock: 85, imageUrl: "https://images.unsplash.com/photo-1628556270448-3c2c1e7e4f0d?w=400&q=80" },
    { name: "Curry Leaves", description: "Kadi patta.", price: 20, unit: "bunch", stock: 90, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Turmeric Powder", description: "Haldi.", price: 320, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&q=80" },
    { name: "Red Chilli Powder", description: "Lal mirch.", price: 280, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Cumin Seeds", description: "Jeera.", price: 220, unit: "kg", stock: 55, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Coriander Seeds", description: "Dhania sabut.", price: 180, unit: "kg", stock: 65, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Black Pepper", description: "Kali mirch.", price: 450, unit: "kg", stock: 45, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Cardamom Green", description: "Elaichi.", price: 2200, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Cinnamon Sticks", description: "Dalchini.", price: 580, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Cloves", description: "Laung.", price: 650, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Bay Leaves", description: "Tej patta.", price: 380, unit: "kg", stock: 30, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Fenugreek Seeds", description: "Methi dana.", price: 150, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Mustard Seeds", description: "Rai.", price: 120, unit: "kg", stock: 58, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Fennel Seeds", description: "Saunf.", price: 200, unit: "kg", stock: 42, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Dry Red Chilli", description: "Sookhi lal mirch.", price: 250, unit: "kg", stock: 48, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Asafoetida", description: "Hing.", price: 1200, unit: "100gm", stock: 35, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Nutmeg", description: "Jaiphal.", price: 850, unit: "kg", stock: 22, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Star Anise", description: "Chakri phool.", price: 420, unit: "kg", stock: 28, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80" },
    { name: "Basil Leaves", description: "Tulsi.", price: 45, unit: "bunch", stock: 40, imageUrl: "https://images.unsplash.com/photo-1628556270448-3c2c1e7e4f0d?w=400&q=80" },
    { name: "Dill Leaves", description: "Suva.", price: 35, unit: "bunch", stock: 38 },
  ],
};

async function main() {
  const hashedPassword = await bcrypt.hash("password123", 10);

  const categories = [
    { name: "Vegetables", slug: "vegetables", description: "Fresh vegetables direct from farm" },
    { name: "Fruits", slug: "fruits", description: "Seasonal fruits from local farms" },
    { name: "Grains & Pulses", slug: "grains-pulses", description: "Grains and pulses, farmer-direct" },
    { name: "Dairy", slug: "dairy", description: "Dairy from local farms" },
    { name: "Organic & Natural", slug: "organic-natural", description: "Organic produce, farm-fresh" },
    { name: "Herbs & Spices", slug: "herbs-spices", description: "Herbs and spices, direct from farm" },
  ];

  for (const cat of categories) {
    const imageUrl = CATEGORY_IMAGES[cat.slug] || null;
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { description: cat.description, imageUrl },
      create: { ...cat, imageUrl },
    });
  }

  await prisma.category.deleteMany({
    where: { slug: { notIn: FARMER_DIRECT_SLUGS } },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@kisanbazaar.com" },
    update: { isVerified: true },
    create: {
      email: "admin@kisanbazaar.com",
      password: hashedPassword,
      role: "admin",
      firstName: "Admin",
      lastName: "User",
      phone: "+919000000000",
      location: "HO",
      isVerified: true,
    },
  });

  const farmer = await prisma.user.upsert({
    where: { email: "farmer@kisanbazaar.com" },
    update: { isVerified: true },
    create: {
      email: "farmer@kisanbazaar.com",
      password: hashedPassword,
      role: "farmer",
      firstName: "Ramesh",
      lastName: "Patil",
      phone: "+919876543210",
      location: "Nashik, Maharashtra",
      isVerified: true,
    },
  });

  const consumer = await prisma.user.upsert({
    where: { email: "consumer@kisanbazaar.com" },
    update: { isVerified: true },
    create: {
      email: "consumer@kisanbazaar.com",
      password: hashedPassword,
      role: "consumer",
      firstName: "Priya",
      lastName: "Sharma",
      phone: "+919876543211",
      location: "Pune, Maharashtra",
      isVerified: true,
    },
  });

  const delivery = await prisma.user.upsert({
    where: { email: "delivery@kisanbazaar.com" },
    update: { isVerified: true },
    create: {
      email: "delivery@kisanbazaar.com",
      password: hashedPassword,
      role: "delivery",
      firstName: "Amit",
      lastName: "Virk",
      phone: "+919876543212",
      location: "Pune, Maharashtra",
      isVerified: true,
    },
  });

  const categoryIds = {};
  for (const slug of Object.keys(PRODUCTS_BY_CATEGORY)) {
    const c = await prisma.category.findUnique({ where: { slug } });
    if (c) categoryIds[slug] = c.id;
  }

  // Dairy and fresh perishables: not returnable; others returnable
  const isReturnableBySlug = (s) => s !== 'dairy';

  // Ensure every category has products. Image paths: /upload/products/{slug}-{index}.jpg
  // (run node backend/scripts/download-seed-images.js to download proper images for each product)
  for (const [slug, products] of Object.entries(PRODUCTS_BY_CATEGORY)) {
    const categoryId = categoryIds[slug];
    if (!categoryId) continue;
    const isReturnable = isReturnableBySlug(slug);
    const existing = await prisma.product.findMany({ where: { categoryId }, orderBy: { createdAt: 'asc' } });
    if (existing.length === 0) {
      for (let i = 0; i < products.length; i++) {
        const p = products[i];
        await prisma.product.create({
          data: {
            name: p.name,
            description: p.description,
            categoryId,
            farmerId: farmer.id,
            price: p.price,
            mrp: p.price * 1.1,
            unit: p.unit,
            stock: p.stock,
            location: "Nashik",
            imageUrl: `${UPLOAD_PREFIX}/products/${slug}-${i}.jpg`,
            isReturnable,
          },
        });
      }
    } else {
      for (let i = 0; i < existing.length; i++) {
        await prisma.product.update({
          where: { id: existing[i].id },
          data: { imageUrl: `${UPLOAD_PREFIX}/products/${slug}-${i}.jpg`, isReturnable },
        });
      }
      for (let i = existing.length; i < products.length; i++) {
        const p = products[i];
        await prisma.product.create({
          data: {
            name: p.name,
            description: p.description,
            categoryId,
            farmerId: farmer.id,
            price: p.price,
            mrp: p.price * 1.1,
            unit: p.unit,
            stock: p.stock,
            location: "Nashik",
            imageUrl: `${UPLOAD_PREFIX}/products/${slug}-${i}.jpg`,
            isReturnable,
          },
        });
      }
      if (products.length > existing.length) console.log(`Added ${products.length - existing.length} products to category ${slug}.`);
    }
  }
  console.log("Seed: all categories have products (dairy = non-returnable); image paths use /upload/products/{slug}-{index}.jpg (run download-seed-images.js to fetch images).");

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

  await prisma.siteConfig.upsert({
    where: { key: "platformFees" },
    update: {},
    create: {
      key: "platformFees",
      value: JSON.stringify({
        handlingCharge: 5,
        deliveryCharge: 15,
        deliveryFreeAboveAmount: 500,
      }),
    },
  });

  await prisma.siteConfig.upsert({
    where: { key: "returnPolicy" },
    update: {},
    create: {
      key: "returnPolicy",
      value: JSON.stringify({ returnWindowHours: 48, defaultReturnable: true }),
    },
  });

  // Demo data: one consumer (Client), one delivered order, one return request
  const demoClient = await prisma.client.upsert({
    where: { phone: "9876543211" },
    update: {},
    create: {
      phone: "9876543211",
      firstName: "Demo",
      lastName: "Consumer",
      location: "Pune",
      isVerified: true,
    },
  });

  const vegCategoryId = categoryIds["vegetables"];
  const firstProduct = vegCategoryId
    ? await prisma.product.findFirst({ where: { categoryId: vegCategoryId }, orderBy: { createdAt: "asc" } })
    : null;
  if (firstProduct && firstProduct.stock >= 2) {
    await prisma.address.create({
      data: {
        clientId: demoClient.id,
        label: "Home",
        fullName: "Demo Consumer",
        phoneNumber: "9876543211",
        addressLine: "123 Demo Street",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        isDefault: true,
      },
    }).catch(() => {});

    const demoOrder = await prisma.order.create({
      data: {
        clientId: demoClient.id,
        status: "delivered",
        orderType: "pickup",
        total: firstProduct.price * 2,
        mrpTotal: (firstProduct.mrp || firstProduct.price) * 2,
        handlingCharge: 5,
        deliveryCharge: 0,
        discountAmount: 0,
        deliveryDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        items: {
          create: [
            { productId: firstProduct.id, quantity: 2, price: firstProduct.price },
          ],
        },
      },
      include: { items: true },
    });
    await prisma.product.update({
      where: { id: firstProduct.id },
      data: { stock: firstProduct.stock - 2 },
    });
    await prisma.returnRequest.create({
      data: {
        orderId: demoOrder.id,
        orderItemId: demoOrder.items[0].id,
        clientId: demoClient.id,
        reason: "Demo return request",
        details: "For demonstration only",
        status: "requested",
      },
    });
    console.log("Demo data: 1 client, 1 delivered order, 1 return request (order item returnable).");
  }

  console.log("Seed completed: farmer-direct catalog (Vegetables, Fruits, Grains & Pulses, Dairy, Organic, Herbs & Spices), 15+ products per category, returnable/non-returnable, users, coupons, platform fees, return policy, demo order + return.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
