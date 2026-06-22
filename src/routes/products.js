const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    let { limit, category, snapshotTime, cursorUpdatedAt, cursorId } = req.query;
    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      parsedLimit = 20;
    } else if (parsedLimit > 100) {
      parsedLimit = 100;
    }

    if (!snapshotTime) {
      if (cursorUpdatedAt || cursorId) {
        return res.status(400).json({
          error: 'Bad Request',
          message: 'snapshotTime is required when pagination cursors are provided'
        });
      }
      snapshotTime = new Date().toISOString();
    } else {
      const parsedSnapshotDate = new Date(snapshotTime);
      if (isNaN(parsedSnapshotDate.getTime())) {
        return res.status(400).json({
          error: 'Bad Request',
          message: 'Invalid snapshotTime format. Must be a valid ISO-8601 date string'
        });
      }
    }

    if ((cursorUpdatedAt && !cursorId) || (!cursorUpdatedAt && cursorId)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Both cursorUpdatedAt and cursorId must be provided together for pagination'
      });
    }

    if (cursorId && !mongoose.Types.ObjectId.isValid(cursorId)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid cursorId format. Must be a valid 24-character hex MongoDB ObjectId'
      });
    }

    if (cursorUpdatedAt && isNaN(new Date(cursorUpdatedAt).getTime())) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid cursorUpdatedAt format. Must be a valid ISO-8601 date string'
      });
    }

    const snapshotDate = new Date(snapshotTime);
    const query = {
      updatedAt: { $lte: snapshotDate }
    };

    if (category) {
      query.category = category.trim();
    }

    if (cursorUpdatedAt && cursorId) {
      const cursorDate = new Date(cursorUpdatedAt);
      const cursorObjectId = new mongoose.Types.ObjectId(cursorId);

      query.$or = [
        { updatedAt: { $lt: cursorDate } },
        {
          updatedAt: cursorDate,
          _id: { $lt: cursorObjectId }
        }
      ];
    }

    const products = await Product.find(query)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(parsedLimit + 1)
      .lean();

    const hasNextPage = products.length > parsedLimit;
    const paginatedProducts = hasNextPage ? products.slice(0, parsedLimit) : products;

    let nextCursor = null;
    if (hasNextPage && paginatedProducts.length > 0) {
      const lastProduct = paginatedProducts[paginatedProducts.length - 1];
      nextCursor = {
        updatedAt: lastProduct.updatedAt.toISOString(),
        _id: lastProduct._id.toString()
      };
    }


    const countQuery = {
      updatedAt: { $lte: snapshotDate }
    };
    if (category) {
      countQuery.category = category.trim();
    }
    const count = await Product.countDocuments(countQuery);

    return res.status(200).json({
      snapshotTime,
      products: paginatedProducts.map(p => ({
        _id: p._id.toString(),
        name: p.name,
        category: p.category,
        price: p.price,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
      })),
      nextCursor,
      hasNextPage,
      count
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
