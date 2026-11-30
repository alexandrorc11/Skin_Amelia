// ayudantes para crear elementos
// siempre usamos textcontent y nunca innerhtml
// asi un nombre de producto con codigo raro se ve como texto y no se ejecuta
export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// muestra un mensaje de error o de exito dentro de un contenedor
// si no se manda texto solo limpia el mensaje anterior
export function showMessage(container, text, type) {
  container.replaceChildren();
  if (text) container.append(el('div', text, `message ${type}`));
}
