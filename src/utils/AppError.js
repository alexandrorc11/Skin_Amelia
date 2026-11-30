// error que nosotros lanzamos a proposito. lleva el codigo http que se debe responder
class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

module.exports = AppError;
