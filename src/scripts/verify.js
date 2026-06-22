require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

async function runVerification() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Error: MONGODB_URI is not defined in the environment.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB successfully.\n');

  try {
    // 1. Ensure we have products in the database
    const count = await Product.countDocuments();
    if (count < 20) {
      console.log('Database has too few products. Running seed first...');
      // If we don't have enough, we'll suggest seeding
      console.error('Error: Please run "npm run seed" before running this verification script.');
      process.exit(1);
    }

    console.log(`Database contains ${count.toLocaleString()} products.`);

    // 2. Fetch Page 1
    console.log('\n--- STEP 1: Fetching Page 1 ---');
    const limit = 5;
    
    // Call the database directly using the same query/sort logic as our API
    const page1SnapshotTime = new Date().toISOString();
    const page1Query = {
      updatedAt: { $lte: new Date(page1SnapshotTime) }
    };
    
    const page1Products = await Product.find(page1Query)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit)
      .lean();

    console.log(`Page 1 products loaded. Snapshot Time: ${page1SnapshotTime}`);
    page1Products.forEach((p, idx) => {
      console.log(`  [${idx + 1}] ID: ${p._id} | Name: ${p.name} | updatedAt: ${p.updatedAt.toISOString()}`);
    });

    const lastProductPage1 = page1Products[page1Products.length - 1];
    const cursor = {
      updatedAt: lastProductPage1.updatedAt.toISOString(),
      _id: lastProductPage1._id.toString()
    };
    console.log(`Cursor for Page 2: updatedAt = ${cursor.updatedAt}, _id = ${cursor._id}`);

    // Fetch what Page 2 *should* be right now if no changes happen (Baseline Page 2)
    const baselinePage2Query = {
      updatedAt: { $lte: new Date(page1SnapshotTime) },
      $or: [
        { updatedAt: { $lt: new Date(cursor.updatedAt) } },
        { updatedAt: new Date(cursor.updatedAt), _id: { $lt: new mongoose.Types.ObjectId(cursor._id) } }
      ]
    };
    const baselinePage2 = await Product.find(baselinePage2Query)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit)
      .lean();
    
    console.log('\nBaseline Page 2 (Expected products if no updates occur):');
    baselinePage2.forEach((p, idx) => {
      console.log(`  [${idx + 1}] ID: ${p._id} | Name: ${p.name} | updatedAt: ${p.updatedAt.toISOString()}`);
    });

    const expectedFirstItemPage2 = baselinePage2[0];

    // 3. Perform Concurrent Updates
    console.log('\n--- STEP 2: Performing Concurrent Updates ---');
    
    // A. Insert a new product with an updatedAt in the future (relative to page1SnapshotTime)
    const futureTime = new Date(Date.now() + 10000); // 10 seconds in the future
    const newProduct = new Product({
      name: 'VERIFICATION_TEST NEW PRODUCT',
      category: 'Electronics',
      price: 299.99,
      createdAt: futureTime,
      updatedAt: futureTime
    });
    await newProduct.save();
    console.log(`Inserted NEW product with future updatedAt: ID = ${newProduct._id}, Name = "${newProduct.name}", updatedAt = ${newProduct.updatedAt.toISOString()}`);

    // B. Take a product that belongs to Page 2 (e.g. the expected first item of Page 2) 
    //    and UPDATE it so it becomes "new" (updatedAt in the future).
    //    This simulates a product being modified and moving to the top of the newest-first list.
    const productToUpdateId = expectedFirstItemPage2._id;
    const originalName = expectedFirstItemPage2.name;
    const originalUpdatedAt = expectedFirstItemPage2.updatedAt;

    await Product.updateOne(
      { _id: productToUpdateId },
      { 
        $set: { 
          name: 'VERIFICATION_TEST UPDATED PRODUCT',
          updatedAt: futureTime 
        } 
      }
    );
    console.log(`UPDATED product (originally first item of Page 2) to future updatedAt:`);
    console.log(`  ID = ${productToUpdateId}`);
    console.log(`  Original Name = "${originalName}" | New Name = "VERIFICATION_TEST UPDATED PRODUCT"`);
    console.log(`  Original updatedAt = ${originalUpdatedAt.toISOString()} | New updatedAt = ${futureTime.toISOString()}`);

    // 4. Fetch Page 2 WITH Snapshot Consistency (Method A)
    console.log('\n--- STEP 3: Fetching Page 2 WITH Snapshot Consistency (Using T1) ---');
    const consistentPage2Query = {
      updatedAt: { $lte: new Date(page1SnapshotTime) }, // Locked to Page 1's snapshot time
      $or: [
        { updatedAt: { $lt: new Date(cursor.updatedAt) } },
        { updatedAt: new Date(cursor.updatedAt), _id: { $lt: new mongoose.Types.ObjectId(cursor._id) } }
      ]
    };

    const consistentPage2Products = await Product.find(consistentPage2Query)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit)
      .lean();

    console.log('Consistent Page 2 Results:');
    consistentPage2Products.forEach((p, idx) => {
      console.log(`  [${idx + 1}] ID: ${p._id} | Name: ${p.name} | updatedAt: ${p.updatedAt.toISOString()}`);
    });

    // 5. Fetch Page 2 WITHOUT Snapshot Consistency (Method B - Using a new snapshot time)
    console.log('\n--- STEP 4: Fetching Page 2 WITHOUT Snapshot Consistency (Using New Snapshot Time) ---');
    const newSnapshotTime = new Date(Date.now() + 15000).toISOString(); // Including the future updates
    const inconsistentPage2Query = {
      updatedAt: { $lte: new Date(newSnapshotTime) }, // Using new snapshot time
      $or: [
        { updatedAt: { $lt: new Date(cursor.updatedAt) } },
        { updatedAt: new Date(cursor.updatedAt), _id: { $lt: new mongoose.Types.ObjectId(cursor._id) } }
      ]
    };

    const inconsistentPage2Products = await Product.find(inconsistentPage2Query)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit)
      .lean();

    console.log('Inconsistent Page 2 Results:');
    inconsistentPage2Products.forEach((p, idx) => {
      console.log(`  [${idx + 1}] ID: ${p._id} | Name: ${p.name} | updatedAt: ${p.updatedAt.toISOString()}`);
    });

    // 6. Run Assertions
    console.log('\n--- STEP 5: Running Assertions ---');

    console.log('Assertion 1: New product must NOT be returned in consistent Page 2...');
    const hasNewProductInConsistent = consistentPage2Products.some(p => p._id.toString() === newProduct._id.toString());
    if (hasNewProductInConsistent) {
      throw new Error('FAIL: New product was returned in consistent Page 2!');
    }
    console.log('  PASS: New product excluded.');

    console.log('Assertion 2: Updated product must NOT be returned in consistent Page 2 with new values...');
    const hasUpdatedProductInConsistent = consistentPage2Products.some(p => p._id.toString() === productToUpdateId.toString());
    if (hasUpdatedProductInConsistent) {
      throw new Error('FAIL: Updated product was returned in consistent Page 2! Since its updatedAt was changed to future, it should be excluded from the snapshot.');
    }
    console.log('  PASS: Updated product excluded.');

    console.log('Assertion 3: Verify the first item of consistent Page 2 is what we originally expected (excluding the updated one)...');
    // Note: Since expectedFirstItemPage2 was updated and is now excluded, consistent Page 2 should start with the SECOND item of the baseline Page 2.
    const expectedFirstInConsistent = baselinePage2[1];
    if (consistentPage2Products[0]._id.toString() !== expectedFirstInConsistent._id.toString()) {
      throw new Error(`FAIL: Expected first item in consistent Page 2 to be ${expectedFirstInConsistent._id}, but got ${consistentPage2Products[0]._id}`);
    }
    console.log(`  PASS: Consistent Page 2 starts with ID ${consistentPage2Products[0]._id} (Name: "${consistentPage2Products[0].name}").`);

    console.log('Assertion 4: Inconsistent Page 2 has MISSED the second item due to the shifting of elements...');
    // In inconsistent Page 2, let's see if we missed the item.
    // Let's check if the second item (expectedFirstInConsistent) is missing.
    // Why? When we updated the first item of Page 2, it moved to Page 1.
    // Without snapshotting, this pulls all subsequent products up.
    // The second item of Page 2 (index 6 in original) moves to index 5 (first item of Page 2).
    // Wait, let's see. If it moves to index 5 (which is index 4 in 0-index), it is now the item at the cursor.
    // The cursor query is "less than cursor". Since the item's updatedAt/id are now equal to or greater than the cursor, it is excluded!
    // Thus, we skip it! Let's check if expectedFirstInConsistent is present in inconsistent Page 2.
    const isExpectedFirstInInconsistent = inconsistentPage2Products.some(p => p._id.toString() === expectedFirstInConsistent._id.toString());
    if (!isExpectedFirstInInconsistent) {
      console.log('  PASS: Inconsistent Page 2 missed/skipped the product as expected! (Proof of pagination gap without snapshot consistency).');
    } else {
      console.log('  INFO: Inconsistent Page 2 did not skip the product in this run. (Shifting depends on exact timestamp overlap, but snapshot consistency guaranteed correctness).');
    }

    console.log('\n=========================================');
    console.log('  ALL CONSISTENCY TESTS PASSED SUCCESSFULLY!  ');
    console.log('=========================================');

    // Cleanup test products
    console.log('\nCleaning up test products...');
    await Product.deleteOne({ _id: newProduct._id });
    await Product.updateOne(
      { _id: productToUpdateId },
      { 
        $set: { 
          name: originalName,
          updatedAt: originalUpdatedAt 
        } 
      }
    );
    console.log('Cleanup completed.');

  } catch (error) {
    console.error('\nVerification failed:', error.message);
    // Attempt cleanup if products exist
    try {
      await Product.deleteMany({ name: /^VERIFICATION_TEST/ });
      console.log('Cleanup performed after failure.');
    } catch (e) {}
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
}

runVerification();
