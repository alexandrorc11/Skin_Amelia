const env = require('../config/env');

// notificaciones al cliente cuando cambia su pedido (hu-11)
// en un proyecto real aqui se mandaria un correo con un servicio como sendgrid
// por ahora el mensaje se escribe en la consola del servidor (logs de render)

const STATUS_LABELS = { preparacion: 'En preparación', enviado: 'Enviado', entregado: 'Entregado' };

const notifications = {
  // esta funcion es la que "manda" el mensaje. las pruebas la cambian para simular una falla
  send(to, message) {
    if (!env.isTest) console.log(`[notificacion] para ${to}: ${message}`);
  },

  // si falla el envio solo se registra el error y el cambio de estado no se revierte
  orderStatusChanged(order, status) {
    try {
      notifications.send(order.client.email, `Tu pedido #${order.id} ahora está: ${STATUS_LABELS[status]}`);
      return true;
    } catch (error) {
      console.error(`[notificacion] no se pudo avisar del pedido #${order.id}: ${error.message}`);
      return false;
    }
  }
};

module.exports = notifications;
