require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

const ADJECTIVES = ['Wireless', 'Ergonomic', 'Portable', 'Durable', 'Sleek', 'Premium', 'Eco-Friendly', 'Smart', 'Classic', 'Ultra'];
const MATERIALS = ['Wooden', 'Metal', 'Plastic', 'Leather', 'Silicon', 'Glass', 'Carbon Fiber', 'Aluminum', 'Cotton', 'Steel'];
const NOUNS = ['Speaker', 'Chair', 'Bottle', 'Wallet', 'Charger', 'Watch', 'Backpack', 'Lamp', 'Keyboard', 'Mouse'];
const CATEGORIES = [
  'Electronics',
  'Apparel',
  'Home & Kitchen',
  'Books',
  'Beauty & Personal Care',
  'Sports & Outdoors',
  'Toys & Games',
  'Automotive',
  'Grocery',
  'Tools & Home Improvement'
];

async function seedDatabase() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Error: MONGODB_URI is not defined in the environment variables.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB successfully.');

  // Drop the existing collection to ensure we have exactly 200,000 products
  console.log('Dropping existing products collection...');
  try {
    await Product.collection.drop();
    console.log('Collection dropped.');
  } catch (error) {
    if (error.code === 26) {
      console.log('Collection does not exist, skipping drop.');
    } else {
      console.error('Error dropping collection:', error.message);
    }
  }

  // Ensure indexes are created
  console.log('Creating indexes...');
  await Product.createIndexes();
  console.log('Indexes created successfully.');

  const TOTAL_PRODUCTS = 200000;
  const BATCH_SIZE = 10000;
  const totalBatches = TOTAL_PRODUCTS / BATCH_SIZE;

  console.log(`Starting seed of ${TOTAL_PRODUCTS.toLocaleString()} products in batches of ${BATCH_SIZE.toLocaleString()}...`);
  
  const startTime = Date.now();
  const now = Date.now();
  const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;

  for (let batchNum = 1; batchNum <= totalBatches; batchNum++) {
    const products = [];

    for (let i = 0; i < BATCH_SIZE; i++) {
      const serialNum = (batchNum - 1) * BATCH_SIZE + i + 1;
      
      const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
      const mat = MATERIALS[Math.floor(Math.random() * MATERIALS.length)];
      const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
      const name = `${adj} ${mat} ${noun} #${serialNum}`;

      const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
      
      // Random price between 5.00 and 1000.00
      const price = parseFloat((Math.random() * 995 + 5).toFixed(2));

      // Distribute updatedAt and createdAt over the last 30 days
      const timeOffset = Math.floor(Math.random() * thirtyDaysInMs);
      const createdAt = new Date(now - timeOffset);
      const updatedAt = new Date(createdAt.getTime()); // Initially same as createdAt

      products.push({
        name,
        category,
        price,
        createdAt,
        updatedAt
      });
    }

    // Insert batch using collection.insertMany for high performance (bypasses mongoose doc wrappers)
    await Product.collection.insertMany(products);
    
    const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(1);
    const progress = ((batchNum / totalBatches) * 100).toFixed(0);
    console.log(`Seeded batch ${batchNum}/${totalBatches} (${progress}%) - Cumulative time: ${elapsedSeconds}s`);
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\nSeeding completed successfully!`);
  console.log(`Total Products: ${(await Product.countDocuments()).toLocaleString()}`);
  console.log(`Time taken: ${duration} seconds`);

  await mongoose.connection.close();
  console.log('MongoDB connection closed.');
}

seedDatabase().catch((error) => {
  console.error('Fatal error during seeding:', error);
  mongoose.connection.close();
  process.exit(1);
});
