const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
  },
  {
    timestamps: true, 
  }
);

ProductSchema.index({ updatedAt: -1, _id: -1 });
ProductSchema.index({ category: 1, updatedAt: -1, _id: -1 });
module.exports = mongoose.model('Product', ProductSchema);
