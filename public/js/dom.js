// ayudantes para crear elementos
// siempre usamos textcontent y nunca innerhtml
// asi un nombre de producto con codigo raro se ve como texto y no se ejecuta
export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// esto muestra un mensaje de error o de exito dentro de un contenedor
// si no se manda texto solo borra el mensaje anterior
export function showMessage(container, text, type) {
  container.replaceChildren();
  if (text) container.append(el('div', text, `message ${type}`));
}

// esto pone el precio en pesos con el formato de mexico
const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const money = (value) => currency.format(value);

// las fechas de la base son solo el dia (date) como aaaa-mm-dd
// se usa el mediodia para que la zona horaria no la mueva al dia anterior
export const formatDate = (value) => new Date(`${value}T12:00:00Z`)
  .toLocaleDateString('es-MX', { dateStyle: 'medium' });

// estrellas de texto para la calificacion y si no hay calificaciones lo dice (hu-13)
export function stars(rating, count) {
  if (rating === null || rating === undefined) return el('span', 'Sin calificaciones', 'small muted');
  const full = Math.round(rating);
  const text = `${'★'.repeat(full)}${'☆'.repeat(5 - full)} ${rating.toFixed(1)}${count !== undefined ? ` (${count})` : ''}`;
  return el('span', text, 'stars');
}

// cuadro con el dibujo del frasco y el tono cambia segun el id para que no se vean todos iguales
export function productImage(id, extra = '') {
  return el('div', undefined, `product-image tone-${id % 4} ${extra}`.trim());
}

export const STATUS_LABELS = { preparacion: 'En preparación', enviado: 'Enviado', entregado: 'Entregado' };
export const BENEFIT_LABELS = {
  hidratacion: 'Hidratación', antiedad: 'Antiedad', 'control-grasa': 'Control de grasa', antimanchas: 'Antimanchas',
  'proteccion-solar': 'Protección solar', calmante: 'Calmante', limpieza: 'Limpieza'
};

// etiquetas rosas con los beneficios de un producto (hu-04)
export function benefitPills(benefits) {
  const box = el('div', undefined, 'pills');
  benefits.forEach((benefit) => box.append(el('span', BENEFIT_LABELS[benefit] || benefit, 'pill pink')));
  return box;
}

export const SKIN_LABELS = { seca: 'Seca', grasa: 'Grasa', mixta: 'Mixta', normal: 'Normal', sensible: 'Sensible', todas: 'Todas' };

// etiquetas con los tipos de piel de un producto
export function skinPills(skinTypes) {
  const box = el('div', undefined, 'pills');
  skinTypes.forEach((type) => box.append(el('span', `Piel ${SKIN_LABELS[type] || type}`, 'pill green')));
  return box;
}
