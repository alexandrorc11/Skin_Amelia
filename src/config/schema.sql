/* tablas iguales al diccionario de datos del documento (seccion 9.1) */
/* los nombres estan en espanol y el codigo js los traduce en los models */
/* donde dice [agregado] la columna no esta en el diccionario pero la pide */
/* el mismo documento en una historia o requisito. hay que agregarla al diccionario */

/* 1. Cliente */
CREATE TABLE IF NOT EXISTS Cliente (
  idCliente  INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     VARCHAR(100) NOT NULL,
  correo     VARCHAR(100) NOT NULL UNIQUE,
  /* va cifrado (rs-10). el texto cifrado mide mas de 15 asi que aqui es 255 */
  telefono   VARCHAR(255) NOT NULL,
  /* hash de bcrypt (rnf-06 y rs-01) */
  contrasena VARCHAR(255) NOT NULL
);

/* 2. Carrito. cada cliente tiene uno (1 a 1) */
CREATE TABLE IF NOT EXISTS Carrito (
  idCarrito     INTEGER PRIMARY KEY AUTOINCREMENT,
  fechaCreacion DATE NOT NULL DEFAULT (date('now')),
  /* suma de los subtotales. se recalcula con calcularTotal() cada vez que cambia */
  total         DECIMAL(10,2) NOT NULL DEFAULT 0,
  fk_idCliente  INT NOT NULL UNIQUE REFERENCES Cliente(idCliente) ON DELETE CASCADE
);

/* 3. DetalleCarrito */
CREATE TABLE IF NOT EXISTS DetalleCarrito (
  idDetalleCarrito INTEGER PRIMARY KEY AUTOINCREMENT,
  cantidad         INT NOT NULL CHECK (cantidad > 0),
  /* precio del producto por la cantidad (calcularSubtotal) */
  subtotal         DECIMAL(10,2) NOT NULL,
  fk_idCarrito     INT NOT NULL REFERENCES Carrito(idCarrito) ON DELETE CASCADE,
  fk_idProducto    INT NOT NULL REFERENCES Producto(idProducto),
  UNIQUE (fk_idCarrito, fk_idProducto)
);

/* 4. Pedido. el total ya incluye el envio (hu-08) */
CREATE TABLE IF NOT EXISTS Pedido (
  idPedido       INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha          DATE NOT NULL DEFAULT (date('now')),
  estatus        VARCHAR(30) NOT NULL DEFAULT 'preparacion'
                 CHECK (estatus IN ('preparacion', 'enviado', 'entregado')),
  total          DECIMAL(10,2) NOT NULL CHECK (total > 0),
  /* [agregado] la pide la hu-08. va cifrada (rs-10) */
  direccionEnvio VARCHAR(500) NOT NULL,
  fk_idCliente   INT NOT NULL REFERENCES Cliente(idCliente)
);

/* 5. DetallePedido. el precio queda fijo aunque el producto cambie */
CREATE TABLE IF NOT EXISTS DetallePedido (
  idDetallePedido INTEGER PRIMARY KEY AUTOINCREMENT,
  cantidad        INT NOT NULL CHECK (cantidad > 0),
  precioUnitario  DECIMAL(10,2) NOT NULL,
  fk_idPedido     INT NOT NULL REFERENCES Pedido(idPedido) ON DELETE CASCADE,
  fk_idProducto   INT NOT NULL REFERENCES Producto(idProducto)
);

/* 6. Pago (1 a 1 con Pedido). nunca se guarda la tarjeta ni el cvv */
CREATE TABLE IF NOT EXISTS Pago (
  idPago      INTEGER PRIMARY KEY AUTOINCREMENT,
  metodoPago  VARCHAR(30) NOT NULL DEFAULT 'tarjeta',
  monto       DECIMAL(10,2) NOT NULL,
  estatus     VARCHAR(20) NOT NULL CHECK (estatus IN ('pendiente', 'validado', 'rechazado')),
  /* [agregado] la piden la hu-09 y el rs-09 (guardar solo referencia y estatus) */
  referencia  VARCHAR(60) NOT NULL,
  fk_idPedido INT NOT NULL UNIQUE REFERENCES Pedido(idPedido) ON DELETE CASCADE
);

/* 7. Producto */
CREATE TABLE IF NOT EXISTS Producto (
  idProducto          INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre              VARCHAR(100) NOT NULL,
  precio              DECIMAL(10,2) NOT NULL CHECK (precio > 0),
  ingredientes        TEXT NOT NULL,
  /* varios tipos separados por coma. ejemplo seca,sensible */
  tipoPielRecomendado VARCHAR(100) NOT NULL,
  /* [agregado] modo de uso y beneficios los piden el rf-01 la hu-04 y la hu-06 */
  modoUso             TEXT NOT NULL,
  beneficios          VARCHAR(200) NOT NULL,
  stock               INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  /* [agregado] baja logica. la piden el rf-03 y las hu-03 y hu-04 */
  activo              INT NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  fk_idCategoria      INT NOT NULL REFERENCES Categoria(idCategoria),
  fk_idMarca          INT NOT NULL REFERENCES Marca(idMarca)
);

/* 8. Categoria */
CREATE TABLE IF NOT EXISTS Categoria (
  idCategoria INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre      VARCHAR(50) NOT NULL UNIQUE COLLATE NOCASE
);

/* 9. Marca */
CREATE TABLE IF NOT EXISTS Marca (
  idMarca INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre  VARCHAR(50) NOT NULL UNIQUE COLLATE NOCASE
);

/* 10. Resena. una por cliente y producto (hu-12) */
CREATE TABLE IF NOT EXISTS Resena (
  idResena      INTEGER PRIMARY KEY AUTOINCREMENT,
  calificacion  INT NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
  comentario    TEXT,
  fk_idCliente  INT NOT NULL REFERENCES Cliente(idCliente) ON DELETE CASCADE,
  fk_idProducto INT NOT NULL REFERENCES Producto(idProducto),
  UNIQUE (fk_idCliente, fk_idProducto)
);

/* 11. Administrador. sin llaves foraneas (solo dependencias en el diagrama de clases) */
CREATE TABLE IF NOT EXISTS Administrador (
  idAdmin    INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     VARCHAR(100) NOT NULL,
  correo     VARCHAR(100) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL
);
