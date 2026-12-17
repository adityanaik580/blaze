const config = window.RUNTIME_CONFIG || {};

export function inventoryForecastMode() {
  return Boolean(config.apiBaseUrl && config.inventoryForecastPath);
}

export async function loadInventoryForecast(sku) {
  if (!inventoryForecastMode()) return null;
  const url = new URL(config.inventoryForecastPath.replace(/^\//, ''), `${config.apiBaseUrl.replace(/\/$/, '')}/`);
  url.searchParams.set('sku', sku);
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Forecast request failed (${response.status}).`);
  return response.json();
}
