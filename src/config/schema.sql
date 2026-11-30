-- tablas del diagrama entidad relacion del sprint 1
-- los nombres de tablas y columnas son los mismos del diagrama
-- carrito detalle carrito pedido pago y resena se agregan en sprints siguientes

CREATE TABLE IF NOT EXISTS Cliente (
  idCliente  INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     TEXT NOT NULL,
  correo     TEXT NOT NULL UNIQUE,
  telefono   TEXT,
  -- aqui se guarda el hash de bcrypt nunca la contrasena real
  contrasena TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Administrador (
  idAdmin    INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     TEXT NOT NULL,
  correo     TEXT NOT NULL UNIQUE,
  contrasena TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Categoria (
  idCategoria INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre      TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE IF NOT EXISTS Marca (
  idMarca INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre  TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE IF NOT EXISTS Producto (
  idProducto          INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre              TEXT NOT NULL,
  precio              REAL NOT NULL CHECK (precio > 0),
  ingredientes        TEXT NOT NULL,
  tipoPielRecomendado TEXT NOT NULL CHECK (tipoPielRecomendado IN ('seca', 'grasa', 'mixta', 'normal', 'sensible', 'todas')),
  stock               INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  -- columna extra que no esta en el diagrama: sirve para dar de baja un producto (hu-16)
  activo              INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  fk_idCategoria      INTEGER NOT NULL REFERENCES Categoria(idCategoria),
  fk_idMarca          INTEGER NOT NULL REFERENCES Marca(idMarca)
);

CREATE INDEX IF NOT EXISTS idx_producto_categoria ON Producto(fk_idCategoria);
CREATE INDEX IF NOT EXISTS idx_producto_marca ON Producto(fk_idMarca);
