// All Checkpoint 2 predictor records live here until the backend contract is available.
// Dates and demand values are illustrative sample data, not model output.
export const predictorItems = [
  { sku: 'PPR-RC-75', name: 'Recycled letter paper', category: 'Paper', warehouse: 'Seattle Central', stock: 222, usage: 31, reorderPoint: 350, leadDays: 12, unit: 'reams', history: [27, 30, 25, 34, 29, 36, 31], urgency: 'Critical', reason: 'Available stock is below its reorder point and estimated supplier lead time.' },
  { sku: 'PPR-LTR-20', name: 'Copy paper · letter', category: 'Paper', warehouse: 'Seattle Central', stock: 0, usage: 18, reorderPoint: 200, leadDays: 9, unit: 'reams', history: [14, 17, 20, 16, 19, 22, 18], urgency: 'Critical', reason: 'No available stock remains. Restock quantity covers the reorder point plus estimated usage during lead time.' },
  { sku: 'PPR-A4-80', name: 'Premium copy paper · A4', category: 'Paper', warehouse: 'Seattle Central', stock: 1060, usage: 52, reorderPoint: 400, leadDays: 8, unit: 'reams', history: [44, 48, 53, 49, 56, 58, 52], urgency: 'Healthy', reason: 'Available stock is above the reorder point.' },
  { sku: 'PKG-KF-12', name: 'Kraft mailers · 12 × 16 in', category: 'Packaging', warehouse: 'Tacoma North', stock: 700, usage: 24, reorderPoint: 300, leadDays: 7, unit: 'units', history: [22, 25, 21, 26, 23, 27, 24], urgency: 'Healthy', reason: 'Available stock is above the reorder point.' },
];
