/* las tablas y columnas son iguales al diagrama entidad relacion del word */
/* por eso los nombres estan en espanol y el codigo js los traduce en los models */
/* en este sprint solo se usan cliente administrador y catalogo */
/* carrito pedido pago y resena se crean en los siguientes sprints */

CREATE TABLE IF NOT EXISTS Cliente (
  idCliente  INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     VARCHAR(100) NOT NULL,
  correo     VARCHAR(254) NOT NULL UNIQUE,
  telefono   VARCHAR(20),
  /* aqui se guarda el hash de bcrypt nunca la contrasena real */
  contrasena VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS Administrador (
  idAdmin    INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     VARCHAR(100) NOT NULL,
  correo     VARCHAR(254) NOT NULL UNIQUE,
  contrasena VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS Categoria (
  idCategoria INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre      VARCHAR(80) NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE IF NOT EXISTS Marca (
  idMarca INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre  VARCHAR(80) NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE IF NOT EXISTS Producto (
  idProducto          INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre              VARCHAR(120) NOT NULL,
  precio              DECIMAL(10,2) NOT NULL CHECK (precio > 0),
  ingredientes        VARCHAR(2000) NOT NULL,
  /* varios tipos pegados con una coma. ejemplo seca y sensible */
  tipoPielRecomendado VARCHAR(100) NOT NULL,
  stock               INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  /* activo no esta en el diagrama todavia. sirve para la baja logica (hu-16) */
  activo              INT NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  fk_idCategoria      INT NOT NULL REFERENCES Categoria(idCategoria),
  fk_idMarca          INT NOT NULL REFERENCES Marca(idMarca)
);
