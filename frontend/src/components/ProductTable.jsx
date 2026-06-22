import React from 'react';

export default function ProductTable({ products }) {
  if (!products || products.length === 0) {
    return <div style={{ margin: '20px 0', color: '#666' }}>No products loaded.</div>;
  }

  return (
    <div style={{ overflowX: 'auto', margin: '20px 0' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #ccc', backgroundColor: '#f9f9f9' }}>
            <th style={{ padding: '8px', border: '1px solid #ddd' }}>ID</th>
            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Name</th>
            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Category</th>
            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Price</th>
            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Updated At</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product._id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '8px', border: '1px solid #ddd', fontFamily: 'monospace', fontSize: '12px' }}>{product._id}</td>
              <td style={{ padding: '8px', border: '1px solid #ddd' }}>{product.name}</td>
              <td style={{ padding: '8px', border: '1px solid #ddd' }}>{product.category}</td>
              <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold' }}>${product.price.toFixed(2)}</td>
              <td style={{ padding: '8px', border: '1px solid #ddd', fontFamily: 'monospace', fontSize: '12px' }}>{product.updatedAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
