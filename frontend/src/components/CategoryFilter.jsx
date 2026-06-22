import React from 'react';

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

export default function CategoryFilter({ selectedCategory, onChange, disabled }) {
  return (
    <div style={{ margin: '15px 0' }}>
      <label htmlFor="category-select" style={{ marginRight: '10px', fontWeight: 'bold' }}>
        Category Filter:
      </label>
      <select
        id="category-select"
        value={selectedCategory}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={{ padding: '5px 10px', fontSize: '14px' }}
      >
        <option value="">All Categories</option>
        {CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>
    </div>
  );
}
