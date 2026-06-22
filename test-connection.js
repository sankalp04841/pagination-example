require('dotenv').config();
const mongoose = require('mongoose');

(async () => {
  try {
    console.log("URI:", process.env.MONGODB_URI);

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("CONNECTED SUCCESSFULLY");
    process.exit(0);
  } catch (err) {
    console.error("FULL ERROR:");
    console.error(err);
    process.exit(1);
  }
})();