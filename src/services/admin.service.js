const AppError = require('../utils/AppError');
const inventoryModel = require('../models/inventory.model');
const reportModel = require('../models/report.model');

// con esta cantidad o menos el producto sale con alerta de bajo inventario (rf-24)
// es un minimo igual para todos porque uno por producto necesitaria otra columna en el diagrama
const LOW_STOCK_LIMIT = 5;
const TOP_PRODUCTS = 5;

// la fecha de hoy menos n dias en formato aaaa-mm-dd
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function inventory() {
  const items = inventoryModel.list().map((item) => ({ ...item, lowStock: item.stock <= LOW_STOCK_LIMIT }));
  return { lowStockLimit: LOW_STOCK_LIMIT, lowStockCount: items.filter((item) => item.lowStock).length, items };
}

function setStock(id, stock) {
  if (!inventoryModel.setStock(id, stock)) throw new AppError(404, 'Producto no encontrado');
  return inventory().items.find((item) => item.id === id);
}

// si no se manda periodo se usan los ultimos 30 dias
function salesReport({ from = daysAgo(30), to = daysAgo(0) }) {
  const { orders, totalSales } = reportModel.sales(from, to);
  return {
    from,
    to,
    orders,
    totalSales,
    averageTicket: orders ? Math.round((totalSales / orders) * 100) / 100 : 0,
    topProducts: reportModel.topProducts(from, to, TOP_PRODUCTS)
  };
}

module.exports = { inventory, setStock, salesReport, LOW_STOCK_LIMIT };
