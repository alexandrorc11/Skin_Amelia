const adminService = require('../services/admin.service');

// inventario y reportes de la administradora
// aqui usamos el mismo patron que en todos los controllers: try catch y un status claro (ver auth.controller.js)

exports.inventory = async (req, res, next) => {
  try {
    res.status(200).json(adminService.inventory());
  } catch (error) {
    next(error);
  }
};

exports.setStock = async (req, res, next) => {
  try {
    res.status(200).json(adminService.setStock(req.data.params.id, req.data.body.stock));
  } catch (error) {
    next(error);
  }
};

exports.salesReport = async (req, res, next) => {
  try {
    res.status(200).json(adminService.salesReport(req.data.query));
  } catch (error) {
    next(error);
  }
};
