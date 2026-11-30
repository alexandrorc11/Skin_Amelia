const AppError = require('../utils/AppError');

// factory method: un solo controlador sirve para categorias y marcas
// recibe el modelo y el nombre que se muestra en los mensajes de error
module.exports = (model, label) => ({
  list: (req, res) => res.json(model.list()),

  create: (req, res) => {
    const id = model.create(req.data.body.nombre);
    res.status(201).json(model.findById(id));
  },

  update: (req, res) => {
    const { id } = req.data.params;
    if (!model.update(id, req.data.body.nombre)) throw new AppError(404, `${label} no encontrada`);
    res.json(model.findById(id));
  }
});
