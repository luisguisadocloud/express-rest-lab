# express-rest-lab — Laboratorio: API REST con Express y PostgreSQL

**Objetivo:** Construir una API REST para registrar clientes en una base de datos PostgreSQL, usando Node.js y Express.

---

## Conceptos previos (Clase 1 y 2)

### El modelo Cliente - Servidor

Todo en la web funciona con este modelo: el **cliente** hace una petición (**request**) y el **servidor** responde (**response**).

```
Cliente  ──── request ────►  Servidor
Cliente  ◄─── response ───  Servidor
```

Ejemplos de clientes HTTP: el navegador, Postman, Thunder Client, `curl`.

---

### Protocolo HTTP

HTTP es el protocolo que define cómo se comunican el cliente y el servidor. Cada mensaje tiene la misma estructura:

**Request (lo que envía el cliente):**
```
POST / HTTP/1.1                    ← Start Line: verbo + ruta + versión
Host: localhost:3000               ← Headers: metadatos
Content-Type: application/json     ← Header: tipo de datos que envío
                                   ← Línea vacía (separador obligatorio)
{ "nombre": "Juan" }               ← Body: datos (solo en POST, PUT, PATCH)
```

**Response (lo que devuelve el servidor):**
```
HTTP/1.1 201 Created               ← Start Line: versión + status code
Content-Type: application/json     ← Headers: metadatos de la respuesta
                                   ← Línea vacía
{ "cliente": { "nombre": "Juan" }} ← Body: datos de respuesta
```

---

### Los 5 Verbos HTTP principales

| Verbo    | Acción                  | ¿Idempotente? | Status de éxito |
|----------|-------------------------|---------------|-----------------|
| `GET`    | Leer/solicitar recurso  | Sí            | `200 OK`        |
| `POST`   | Crear recurso nuevo     | No            | `201 Created`   |
| `PUT`    | Reemplazar recurso completo | Sí        | `200 OK`        |
| `PATCH`  | Modificar parte del recurso | No       | `200 OK`        |
| `DELETE` | Eliminar recurso        | Sí            | `200 OK` / `204 No Content` |

> **Idempotente** significa que hacer la misma petición una o cien veces produce el mismo resultado.

---

### HTTP Status Codes

Los códigos de respuesta indican si la operación fue exitosa o hubo un error:

| Rango   | Categoría             | Ejemplos                              |
|---------|-----------------------|---------------------------------------|
| `1xx`   | Informacional         | `100 Continue`                        |
| `2xx`   | Éxito                 | `200 OK`, `201 Created`, `204 No Content` |
| `3xx`   | Redirección           | `301 Moved Permanently`               |
| `4xx`   | Error del **cliente** | `400 Bad Request`, `404 Not Found`    |
| `5xx`   | Error del **servidor**| `500 Internal Server Error`           |

**Regla práctica:** Si el cliente mandó algo mal → `4xx`. Si el servidor tuvo un problema → `5xx`.

---

## Parte 1 — Setup del proyecto

### Requisitos previos

- [Node.js](https://nodejs.org/) v o superior
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y corriendo
- [Thunder Client](https://www.thunderclient.com/) (extensión de VS Code) o Postman

### 1.1 Crear la carpeta del proyecto

```bash
mkdir express-rest-lab
cd express-rest-lab
```

### 1.2 Inicializar el proyecto Node.js

```bash
npm init -y
```

Esto crea `package.json`, el archivo que describe tu proyecto y sus dependencias.

### 1.3 Instalar Express

```bash
npm install express
```

### 1.4 Crear el archivo principal

```bash
touch index.js
```

### 1.5 Agregar script de inicio en `package.json`

Abre `package.json` y reemplaza la sección `"scripts"`:

```json
"scripts": {
  "start": "node index.js",
  "dev": "node --watch index.js"
},
```

> `node --watch` reinicia el servidor automáticamente cuando guardas cambios (disponible desde Node.js 18).

---

## Parte 2 — API con datos en memoria (sin base de datos)

Primero vamos a hacer funcionar la API guardando datos en un array. Esto nos permite enfocarnos en entender HTTP antes de agregar la base de datos.

### 2.1 Escribir el servidor base

En `index.js`:

```js
const express = require('express')
const app = express()
const port = 3000

// Middleware para poder leer el body en formato JSON
app.use(express.json())

// "Base de datos" simulada en memoria
const clientes = []

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`)
})
```

Verifica que arranca:

```bash
npm run dev
# → Servidor corriendo en http://localhost:3000
```

### 2.2 Endpoint GET — Listar clientes

Agrega esta ruta **antes** de `app.listen`:

```js
// GET / → devuelve todos los clientes
app.get('/', (req, res) => {
  res.status(200).json({ clientes })
})
```

**Prueba en Thunder Client:**
- Método: `GET`
- URL: `http://localhost:3000/`
- Respuesta esperada: `200 OK` con `{ "clientes": [] }`

### 2.3 Endpoint POST — Crear cliente

```js
// POST / → crea un nuevo cliente
app.post('/', (req, res) => {
  const { nombre, fechaNacimiento } = req.body

  const clienteParaRegistrar = { nombre, fechaNacimiento }
  clientes.push(clienteParaRegistrar)

  res.status(201).json({ cliente: clienteParaRegistrar })
})
```

**Prueba en Thunder Client:**
- Método: `POST`
- URL: `http://localhost:3000/`
- Body (JSON):
  ```json
  {
    "nombre": "Ana García",
    "fechaNacimiento": "1995-03-20"
  }
  ```
- Respuesta esperada: `201 Created`

Luego vuelve a hacer `GET /` y verifica que el cliente aparece en la lista.

---

## Parte 3 — Conectar PostgreSQL con Docker

### 3.1 Crear el archivo `docker-compose.yml`

En la raíz del proyecto crea el archivo `docker-compose.yml`:

```yaml
services:
  db:
    image: postgres:16
    container_name: postgres_clientes
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: admin123
      POSTGRES_DB: clientes_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

> **¿Qué hace esto?**
> - Descarga la imagen oficial de PostgreSQL 16
> - Crea una base de datos llamada `clientes_db`
> - La expone en el puerto `5432` de tu máquina
> - `volumes` persiste los datos aunque apagues el contenedor

### 3.2 Levantar la base de datos

```bash
docker compose up -d
```

La bandera `-d` (detached) lo ejecuta en segundo plano.

Verifica que está corriendo:

```bash
docker compose ps
# Debe mostrar el contenedor con estado "running"
```

### 3.3 Instalar el cliente de PostgreSQL para Node.js

```bash
npm install pg
```

`pg` es el paquete que permite conectarnos a PostgreSQL desde Node.js.

### 3.4 Conectar la base de datos en `index.js`

Agrega la configuración de la conexión al inicio de `index.js`, después de importar express:

```js
const { Pool } = require('pg')

// Pool de conexiones a PostgreSQL
// Un "pool" maneja múltiples conexiones de forma eficiente
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'clientes_db',
  user: 'admin',
  password: 'admin123',
})
```

### 3.5 Crear la tabla de clientes

Agrega esta función y ejecútala al arrancar el servidor:

```js
// Crea la tabla si no existe
async function crearTabla() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clientes (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(100) NOT NULL,
      fecha_nacimiento DATE NOT NULL
    )
  `)
  console.log('Tabla clientes lista')
}
```

Y en `app.listen`, llama a la función:

```js
app.listen(port, async () => {
  await crearTabla()
  console.log(`Servidor corriendo en http://localhost:${port}`)
})
```

### 3.6 Actualizar GET — Leer desde la base de datos

Reemplaza el endpoint GET por:

```js
app.get('/', async (req, res) => {
  const resultado = await pool.query('SELECT * FROM clientes')
  res.status(200).json({ clientes: resultado.rows })
})
```

### 3.7 Actualizar POST — Insertar en la base de datos

Reemplaza el endpoint POST por:

```js
app.post('/', async (req, res) => {
  const { nombre, fechaNacimiento } = req.body

  const resultado = await pool.query(
    'INSERT INTO clientes (nombre, fecha_nacimiento) VALUES ($1, $2) RETURNING *',
    [nombre, fechaNacimiento]
  )

  const clienteCreado = resultado.rows[0]

  res.status(201).json({ cliente: clienteCreado })
})
```

> `RETURNING *` hace que PostgreSQL devuelva el registro recién insertado, incluyendo el `id` generado automáticamente.

**Prueba:** Crea un cliente con POST y luego ve a GET. Ahora los datos persisten aunque reinicies el servidor.

---

## Parte 4 — Completar el CRUD

CRUD = **C**reate, **R**ead, **U**pdate, **D**elete. Tenemos C y R. Nos faltan U y D.

### 4.1 GET /:id — Obtener un cliente por ID

```js
app.get('/:id', async (req, res) => {
  const { id } = req.params

  const resultado = await pool.query(
    'SELECT * FROM clientes WHERE id = $1',
    [id]
  )

  if (resultado.rows.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' })
  }

  res.status(200).json({ cliente: resultado.rows[0] })
})
```

**Prueba:**
- `GET http://localhost:3000/1` → debe devolver el cliente con id 1
- `GET http://localhost:3000/999` → debe devolver `404 Not Found`

### 4.2 PUT /:id — Actualizar un cliente completo

```js
app.put('/:id', async (req, res) => {
  const { id } = req.params
  const { nombre, fechaNacimiento } = req.body

  const resultado = await pool.query(
    'UPDATE clientes SET nombre = $1, fecha_nacimiento = $2 WHERE id = $3 RETURNING *',
    [nombre, fechaNacimiento, id]
  )

  if (resultado.rows.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' })
  }

  res.status(200).json({ cliente: resultado.rows[0] })
})
```

### 4.3 DELETE /:id — Eliminar un cliente

```js
app.delete('/:id', async (req, res) => {
  const { id } = req.params

  const resultado = await pool.query(
    'DELETE FROM clientes WHERE id = $1 RETURNING *',
    [id]
  )

  if (resultado.rows.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' })
  }

  res.status(200).json({ mensaje: 'Cliente eliminado', cliente: resultado.rows[0] })
})
```

**Prueba todos los endpoints:**

| Acción                    | Método   | URL                        | Body                                            |
|---------------------------|----------|----------------------------|-------------------------------------------------|
| Listar todos              | `GET`    | `/`                        | —                                               |
| Obtener uno               | `GET`    | `/:id`                     | —                                               |
| Crear                     | `POST`   | `/`                        | `{ "nombre": "...", "fechaNacimiento": "..." }` |
| Actualizar completo       | `PUT`    | `/:id`                     | `{ "nombre": "...", "fechaNacimiento": "..." }` |
| Eliminar                  | `DELETE` | `/:id`                     | —                                               |

---

## Parte 5 — Organizar el proyecto en directorios

Cuando el `index.js` crece, se vuelve difícil de mantener. La convención es separar las responsabilidades en carpetas:

```
express-rest-lab/
├── index.js              ← Solo arranca el servidor
├── src/
│   ├── db.js             ← Configuración de la conexión a la base de datos
│   ├── routes/
│   │   └── clientes.js   ← Definición de las rutas de clientes
│   └── controllers/
│       └── clientes.js   ← Lógica de cada endpoint
├── docker-compose.yml
└── package.json
```

### 5.1 `src/db.js` — Conexión a la base de datos

```js
const { Pool } = require('pg')

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'clientes_db',
  user: 'admin',
  password: 'admin123',
})

module.exports = pool
```

### 5.2 `src/controllers/clientes.js` — Lógica de negocio

```js
const pool = require('../db')

const listarClientes = async (req, res) => {
  const resultado = await pool.query('SELECT * FROM clientes')
  res.status(200).json({ clientes: resultado.rows })
}

const obtenerCliente = async (req, res) => {
  const { id } = req.params
  const resultado = await pool.query('SELECT * FROM clientes WHERE id = $1', [id])
  if (resultado.rows.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' })
  }
  res.status(200).json({ cliente: resultado.rows[0] })
}

const crearCliente = async (req, res) => {
  const { nombre, fechaNacimiento } = req.body
  const resultado = await pool.query(
    'INSERT INTO clientes (nombre, fecha_nacimiento) VALUES ($1, $2) RETURNING *',
    [nombre, fechaNacimiento]
  )
  res.status(201).json({ cliente: resultado.rows[0] })
}

const actualizarCliente = async (req, res) => {
  const { id } = req.params
  const { nombre, fechaNacimiento } = req.body
  const resultado = await pool.query(
    'UPDATE clientes SET nombre = $1, fecha_nacimiento = $2 WHERE id = $3 RETURNING *',
    [nombre, fechaNacimiento, id]
  )
  if (resultado.rows.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' })
  }
  res.status(200).json({ cliente: resultado.rows[0] })
}

const eliminarCliente = async (req, res) => {
  const { id } = req.params
  const resultado = await pool.query(
    'DELETE FROM clientes WHERE id = $1 RETURNING *',
    [id]
  )
  if (resultado.rows.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' })
  }
  res.status(200).json({ mensaje: 'Cliente eliminado', cliente: resultado.rows[0] })
}

module.exports = {
  listarClientes,
  obtenerCliente,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
}
```

### 5.3 `src/routes/clientes.js` — Definición de rutas

```js
const { Router } = require('express')
const {
  listarClientes,
  obtenerCliente,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
} = require('../controllers/clientes')

const router = Router()

router.get('/', listarClientes)
router.get('/:id', obtenerCliente)
router.post('/', crearCliente)
router.put('/:id', actualizarCliente)
router.delete('/:id', eliminarCliente)

module.exports = router
```

### 5.4 `index.js` final — Solo arranca el servidor

```js
const express = require('express')
const clientesRouter = require('./src/routes/clientes')

const app = express()
const port = 3000

app.use(express.json())

// Montamos las rutas de clientes en el path /clientes
app.use('/clientes', clientesRouter)

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`)
})
```

> Nota: al montar las rutas en `/clientes`, los endpoints ahora son:
> - `GET /clientes`
> - `POST /clientes`
> - `GET /clientes/:id`
> - etc.

---

## Referencia rápida de comandos

```bash
# Instalar dependencias
npm install

# Levantar la base de datos
docker compose up -d

# Correr el servidor (con auto-reload)
npm run dev

# Apagar la base de datos
docker compose down

# Apagar y borrar los datos (¡cuidado!)
docker compose down -v
```

---

## Próximos pasos (fuera del alcance de este laboratorio)

- Variables de entorno con `dotenv` (no dejar contraseñas en el código)
- Validación de datos de entrada
- Manejo de errores centralizado
- PATCH — actualización parcial
- Paginación en el GET de listado
