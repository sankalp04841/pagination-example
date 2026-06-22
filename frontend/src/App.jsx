import React, { useState, useEffect } from 'react';
import { fetchProducts } from './api';
import CategoryFilter from './components/CategoryFilter';
import ProductTable from './components/ProductTable';

export default function App() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('');
  const [snapshotTime, setSnapshotTime] = useState('');
  const [nextCursor, setNextCursor] = useState(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load products (handles both initial page and next page requests)
  const getProductsData = async (selectedCategory, isLoadMore = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        limit: 20,
        category: selectedCategory || undefined
      };

      if (isLoadMore) {
        params.snapshotTime = snapshotTime;
        if (nextCursor) {
          params.cursorUpdatedAt = nextCursor.updatedAt;
          params.cursorId = nextCursor._id;
        }
      }

      const data = await fetchProducts(params);

      if (isLoadMore) {
        setProducts((prev) => [...prev, ...data.products]);
      } else {
        setProducts(data.products);
        setSnapshotTime(data.snapshotTime);
      }

      setNextCursor(data.nextCursor);
      setHasNextPage(data.hasNextPage);
      setTotalCount(data.count);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Trigger load when component mounts
  useEffect(() => {
    getProductsData('', false);
  }, []);

  const handleCategoryChange = (newCategory) => {
    setCategory(newCategory);
    setProducts([]);
    setSnapshotTime('');
    setNextCursor(null);
    setHasNextPage(false);
    setTotalCount(0);
    getProductsData(newCategory, false);
  };

  const handleResetSession = () => {
    setProducts([]);
    setSnapshotTime('');
    setNextCursor(null);
    setHasNextPage(false);
    setTotalCount(0);
    getProductsData(category, false);
  };

  const handleLoadMore = () => {
    if (hasNextPage && nextCursor && !loading) {
      getProductsData(category, true);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#fff', color: '#333' }}>
      <h1>Product Catalog (Vite Test App)</h1>
      <p style={{ color: '#666' }}>Demonstrates Keyset Pagination and Snapshot Consistency in MongoDB.</p>

      {error && (
        <div style={{ padding: '10px', backgroundColor: '#fee2e2', border: '1px solid #f87171', color: '#991b1b', margin: '15px 0', borderRadius: '4px' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Current State Display */}
      <div style={{ border: '1px solid #ccc', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '4px', margin: '15px 0' }}>
        <h3 style={{ margin: '0 0 10px 0' }}>Current Session State</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          <div><strong>Total Matched in DB:</strong> {totalCount.toLocaleString()}</div>
          <div><strong>Loaded on Page:</strong> {products.length}</div>
          <div><strong>Category Filter:</strong> {category || 'All Categories'}</div>
          <div style={{ gridColumn: 'span 2' }}>
            <strong>Session snapshotTime:</strong> <span style={{ fontFamily: 'monospace', color: '#c2410c' }}>{snapshotTime || 'Not set'}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
        <CategoryFilter selectedCategory={category} onChange={handleCategoryChange} disabled={loading} />
        <button onClick={handleResetSession} disabled={loading} style={{ padding: '6px 12px', cursor: 'pointer', height: '30px' }}>
          Reset Session
        </button>
      </div>

      {/* Main product view table */}
      {loading && products.length === 0 ? (
        <div style={{ padding: '20px 0' }}>Loading products...</div>
      ) : (
        <ProductTable products={products} />
      )}

      {/* Load More pagination button */}
      {hasNextPage && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '30px 0' }}>
          <button 
            onClick={handleLoadMore} 
            disabled={loading} 
            style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer', width: '200px' }}
          >
            {loading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
    </div>
  );
}
