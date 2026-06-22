/**
 * Fetch products from the paginated API
 * @param {Object} params
 * @param {number} [params.limit]
 * @param {string} [params.category]
 * @param {string} [params.snapshotTime]
 * @param {string} [params.cursorUpdatedAt]
 * @param {string} [params.cursorId]
 * @returns {Promise<Object>} The API response containing products and pagination metadata
 */
const API_URL = import.meta.env.VITE_API_URL;
export async function fetchProducts({ limit, category, snapshotTime, cursorUpdatedAt, cursorId } = {}) {
  const query = new URLSearchParams();
  
  if (limit) query.append('limit', limit);
  if (category) query.append('category', category);
  if (snapshotTime) query.append('snapshotTime', snapshotTime);
  if (cursorUpdatedAt) query.append('cursorUpdatedAt', cursorUpdatedAt);
  if (cursorId) query.append('cursorId', cursorId);

const response = await fetch(
  `${API_URL}/products?${query.toString()}`
);
  
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch products (${response.status})`);
  }

  return response.json();
}
