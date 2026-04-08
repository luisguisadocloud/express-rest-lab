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
{ "firstName": "Ana", "lastName": "García" }  ← Body: datos (solo en POST, PUT, PATCH)
```

**Response (lo que devuelve el servidor):**
```
HTTP/1.1 201 Created               ← Start Line: versión + status code
Content-Type: application/json     ← Headers: metadatos de la respuesta
                                   ← Línea vacía
{ "cliente": { "firstName": "Ana", "lastName": "García" }} ← Body: datos de respuesta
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
- [Postman](https://www.postman.com/) o [Thunder Client](https://www.thunderclient.com/) (extensión de VS Code)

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

> `node --watch` reinicia el servidor automáticamente cuando guardas cambios (disponible desde Node.js 18, recomendado usar Node.js 22+).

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
const clients = []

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
// GET / → devuelve todos los clients
app.get('/', (req, res) => {
  res.status(200).json({ clients })
})
```

**Prueba en Postman o Thunder Client:**
- Método: `GET`
- URL: `http://localhost:3000/`
- Respuesta esperada: `200 OK` con `{ "clients": [] }`

**O desde la terminal con `curl`:**
```bash
curl http://localhost:3000/
```
> `curl` es un cliente HTTP de línea de comandos. Sin argumentos extra, hace un `GET`. Es lo mismo que lo que hace Thunder Client por debajo — solo que visible.

### 2.3 Endpoint POST — Crear cliente

```js
// POST / → crea un nuevo cliente
app.post('/', (req, res) => {
  const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body

  const newClient = { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance }
  clients.push(newClient)

  res.status(201).json({ client: newClient })
})
```

**Prueba en Postman o Thunder Client:**
- Método: `POST`
- URL: `http://localhost:3000/`
- Body (JSON):
  ```json
  {
    "firstName": "Ana",
    "lastName": "García",
    "email": "ana.garcia@email.com",
    "phone": "+51 999 123 456",
    "birthDate": "1995-03-20",
    "isActive": true,
    "membershipType": "premium",
    "balance": 150.00
  }
  ```
- Respuesta esperada: `201 Created`

**O desde la terminal con `curl`:**
```bash
curl -X POST http://localhost:3000/ \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Ana",
    "lastName": "García",
    "email": "ana.garcia@email.com",
    "phone": "+51 999 123 456",
    "birthDate": "1995-03-20",
    "isActive": true,
    "membershipType": "premium",
    "balance": 150.00
  }'
```
> - `-X POST` → indica el verbo HTTP
> - `-H "Content-Type: application/json"` → agrega el header que le dice al servidor que el body es JSON
> - `-d '...'` → es el body (data) de la petición

> **Tipos de datos que aparecen aquí:**
> | Campo            | Tipo JS   | Tipo SQL         | Notas                             |
> |------------------|-----------|------------------|-----------------------------------|
> | `firstName`      | `string`  | `VARCHAR(100)`   |                                   |
> | `lastName`       | `string`  | `VARCHAR(100)`   |                                   |
> | `email`          | `string`  | `VARCHAR(150)`   | Único por cliente                 |
> | `phone`          | `string`  | `VARCHAR(20)`    | Opcional                          |
> | `birthDate`      | `string`  | `DATE`           | Formato ISO: `"YYYY-MM-DD"`       |
> | `isActive`       | `boolean` | `BOOLEAN`        | `true` / `false`                  |
> | `membershipType` | `string`  | `VARCHAR(20)`    | `"basic"` \| `"premium"` \| `"vip"` |
> | `balance`        | `number`  | `NUMERIC(10,2)`  | Decimal con 2 lugares             |

Luego vuelve a hacer `GET /` y verifica que el cliente aparece en la lista.

---

> **Ejercicio:** Implementa el `GET /:id` que está comentado en el `index.js`. Usa `Array.find()` para buscar el cliente por `id`. Si no existe, responde `404`.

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

### 3.4b — Mejora: mover las credenciales a variables de entorno

Fíjate que en el paso anterior dejaste la contraseña hardcodeada en el código. Si alguna vez subes esto a GitHub, cualquier persona puede verla. Lo correcto es usar **variables de entorno**.

Vamos a aplicar la mejora en pasos para que puedas probar que todo sigue funcionando.

**Paso 1 — Instalar `dotenv` y verificar que el servidor sigue arrancando:**

```bash
npm install dotenv
```

Agrega esta línea al inicio de `index.js`, como primera línea del archivo:

```js
require('dotenv').config()
```

Guarda y verifica que el servidor sigue corriendo sin errores:

```bash
npm run dev
# → Servidor corriendo en http://localhost:3000
```

Nada debería cambiar todavía — `dotenv` carga variables de un archivo `.env` que aún no existe, así que simplemente no hace nada.

---

**Paso 2 — Crear el archivo `.env` con las credenciales:**

Crea el archivo `.env` en la raíz del proyecto:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=clientes_db
DB_USER=admin
DB_PASSWORD=admin123
```

Guarda y verifica que el servidor sigue corriendo:

```bash
npm run dev
# → Servidor corriendo en http://localhost:3000
```

Todavía no pasa nada — el archivo existe, pero el código del `Pool` sigue usando los valores hardcodeados.

---

**Paso 3 — Actualizar el `Pool` para leer desde `process.env`:**

Reemplaza la configuración del `Pool` en `index.js`:

```js
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
})
```

Guarda y prueba un `GET /` desde Postman, Thunder Client o curl. Debe seguir devolviendo datos — ahora leyendo las credenciales desde el archivo `.env`.

---

**Paso 4 — Proteger el archivo `.env` con `.gitignore`:**

Abre el archivo `.gitignore` (o créalo si no existe) y agrega:

```
.env
node_modules/
```

Esto asegura que Git nunca incluya el `.env` en un commit. Las credenciales quedan solo en tu máquina.

> **¿Por qué importa esto?** El código va a GitHub. Las credenciales no deben ir nunca ahí. `.env` es el contrato entre "lo que el código necesita" y "los valores que dependen del entorno donde corre".

---

### 3.5 Crear la tabla de clientes

Agrega esta función y ejecútala al arrancar el servidor:

```js
// Crea la tabla si no existe
async function createTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clients (
      id              SERIAL PRIMARY KEY,
      first_name      VARCHAR(100)    NOT NULL,
      last_name       VARCHAR(100)    NOT NULL,
      email           VARCHAR(150)    NOT NULL UNIQUE,
      phone           VARCHAR(20),
      birth_date      DATE            NOT NULL,
      is_active       BOOLEAN         NOT NULL DEFAULT true,
      membership_type VARCHAR(20)     NOT NULL DEFAULT 'basic',
      balance         NUMERIC(10,2)   NOT NULL DEFAULT 0.00
    )
  `)
  console.log('Tabla clients lista')
}
```

> **Columnas nuevas que practicamos aquí:**
> - `UNIQUE` — PostgreSQL rechaza emails duplicados
> - `DEFAULT` — valor automático si no se envía el campo
> - `BOOLEAN` — el driver `pg` lo convierte automáticamente a `true`/`false` en JS
> - `NUMERIC(10,2)` — decimal con precisión exacta (ideal para dinero)

Y en `app.listen`, llama a la función:

```js
app.listen(port, async () => {
  await createTable()
  console.log(`Servidor corriendo en http://localhost:${port}`)
})
```

### 3.6 Actualizar GET — Leer desde la base de datos

Reemplaza el endpoint GET por:

```js
app.get('/', async (req, res) => {
  const result = await pool.query('SELECT * FROM clients')
  res.status(200).json({ clients: result.rows })
})
```

### 3.7 Actualizar POST — Insertar en la base de datos

Reemplaza el endpoint POST por:

```js
app.post('/', async (req, res) => {
  const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body

  const result = await pool.query(
    `INSERT INTO clients
       (first_name, last_name, email, phone, birth_date, is_active, membership_type, balance)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [firstName, lastName, email, phone, birthDate, isActive, membershipType, balance]
  )

  const createdClient = result.rows[0]

  res.status(201).json({ client: createdClient })
})
```

> `RETURNING *` hace que PostgreSQL devuelva el registro recién insertado, incluyendo el `id` generado automáticamente.

**Prueba:** Crea un cliente con POST y luego ve a GET. Ahora los datos persisten aunque reinicies el servidor.

### 3.8 — Nota: camelCase en JS vs snake_case en SQL

Cuando revisas la respuesta del POST, verás algo así:

```json
{
  "client": {
    "id": 1,
    "first_name": "Ana",
    "last_name": "García",
    "email": "ana.garcia@email.com",
    "birth_date": "1995-03-20",
    "is_active": true,
    "membership_type": "premium",
    "balance": "150.00"
  }
}
```

Hay dos cosas que vale la pena notar:

**1. Las claves vienen en `snake_case`**, no en `camelCase`.
Enviaste `firstName`, pero recibes `first_name`. Eso es porque `pg` mapea directamente los nombres de las columnas SQL — y en SQL la convención es `snake_case`. Cuando en la Parte 5 separemos el código en capas, podrías hacer la conversión en el controller antes de responder al cliente. Por ahora, es importante que entiendas de dónde viene esa diferencia.

**2. `balance` llega como string `"150.00"`, no como número.**

> **Atención — esto sorprende a todo el mundo la primera vez.** PostgreSQL usa `NUMERIC` con precisión arbitraria (más preciso que un `float64` de JavaScript). Para no perder decimales, el driver `pg` lo devuelve como string. Si necesitas operarlo como número, conviértelo explícitamente:

```js
parseFloat(result.rows[0].balance) // → 150
```

Agrega un `console.log(result.rows[0])` en el POST y observa la salida en la terminal — es la mejor forma de ver exactamente qué objeto te está entregando `pg`.

### 3.9 — Mejora: manejo de errores con try/catch

Ahora mismo, si la base de datos falla (conexión caída, email duplicado, formato de fecha inválido), tu servidor va a crashear la request y el cliente no recibe ninguna respuesta útil. Peor aún: el error aparece como un stack trace en la consola que no le dice nada al que hizo la petición.

**Paso 1 — Envuelve el handler del POST en un try/catch:**

```js
app.post('/', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body

    const result = await pool.query(
      `INSERT INTO clients
         (first_name, last_name, email, phone, birth_date, is_active, membership_type, balance)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [firstName, lastName, email, phone, birthDate, isActive, membershipType, balance]
    )

    res.status(201).json({ client: result.rows[0] })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Internal server error' })
  }
})
```

Guarda y verifica que el servidor sigue funcionando con un POST normal.

---

**Paso 2 — Provoca el error a propósito:**

Intenta crear dos clientes con el **mismo email**. Envía el mismo POST dos veces seguidas.

Sin el try/catch: el servidor crasheaba y no respondía nada.
Con el try/catch: el servidor responde `500 Internal Server Error` y sigue vivo.

Mira la consola — verás el error de PostgreSQL:
```
error: duplicate key value violates unique constraint "clients_email_key"
```

---

**Paso 3 — Devolver un error más específico al cliente:**

`500` significa "algo salió mal en el servidor, no sé qué". Pero en este caso *sí sabemos* qué salió mal: el email ya existe. Eso es un error del cliente (`4xx`), no del servidor (`5xx`).

PostgreSQL incluye un código de error en la excepción. Para el caso de violación de UNIQUE, el código es `'23505'`:

```js
  } catch (error) {
    console.error(error)

    if (error.code === '23505') {
      return res.status(409).json({ error: 'Email already registered' })
    }

    res.status(500).json({ error: 'Internal server error' })
  }
```

> `409 Conflict` es el status HTTP para "el recurso ya existe y hay un conflicto con el estado actual".

Prueba nuevamente con el email duplicado — ahora el cliente recibe una respuesta clara y el status correcto.

---

> **Ejercicio:** Envía una `birthDate` con formato inválido, por ejemplo `"hola"`. ¿Qué pasa? ¿Qué status devuelve el servidor? ¿Debería ser `500` o algo más específico?

---

## Parte 4 — Completar el CRUD

CRUD = **C**reate, **R**ead, **U**pdate, **D**elete. Tenemos C y R. Nos faltan U y D.

### 4.1 GET /:id — Obtener un cliente por ID

```js
app.get('/:id', async (req, res) => {
  const { id } = req.params

  const result = await pool.query(
    'SELECT * FROM clients WHERE id = $1',
    [id]
  )

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Client not found' })
  }

  res.status(200).json({ client: result.rows[0] })
})
```

**Prueba:**
- `GET http://localhost:3000/1` → debe devolver el cliente con id 1
- `GET http://localhost:3000/999` → debe devolver `404 Not Found`

### 4.2 PUT /:id — Actualizar un cliente completo

```js
app.put('/:id', async (req, res) => {
  const { id } = req.params
  const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body

  const result = await pool.query(
    `UPDATE clients
     SET first_name = $1, last_name = $2, email = $3, phone = $4,
         birth_date = $5, is_active = $6, membership_type = $7, balance = $8
     WHERE id = $9
     RETURNING *`,
    [firstName, lastName, email, phone, birthDate, isActive, membershipType, balance, id]
  )

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Client not found' })
  }

  res.status(200).json({ client: result.rows[0] })
})
```

### 4.3 DELETE /:id — Eliminar un cliente

```js
app.delete('/:id', async (req, res) => {
  const { id } = req.params

  const result = await pool.query(
    'DELETE FROM clients WHERE id = $1 RETURNING *',
    [id]
  )

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Client not found' })
  }

  res.status(200).json({ message: 'Client deleted', client: result.rows[0] })
})
```

**Prueba todos los endpoints:**

| Acción              | Método   | URL    | Body                                                          |
|---------------------|----------|--------|---------------------------------------------------------------|
| Listar todos        | `GET`    | `/`    | —                                                             |
| Obtener uno         | `GET`    | `/:id` | —                                                             |
| Crear               | `POST`   | `/`    | `{ "firstName": "...", "lastName": "...", "email": "...", ... }` |
| Actualizar completo | `PUT`    | `/:id` | `{ "firstName": "...", "lastName": "...", "email": "...", ... }` |
| Eliminar            | `DELETE` | `/:id` | —                                                             |

---

> **Ejercicio:** Haz un `DELETE /999` y luego un `PUT /999`. ¿Se comportan igual? ¿Deberían? Ahora agrega `try/catch` al `PUT` y al `DELETE` igual que hiciste con el `POST`.

---

## Parte 5 — Organizar el proyecto en directorios

Cuando el `index.js` crece, se vuelve difícil de mantener. La convención es separar las responsabilidades en carpetas:

```
express-rest-lab/
├── index.js              ← Solo arranca el servidor
├── src/
│   ├── db.js             ← Configuración de la conexión a la base de datos
│   ├── routes/
│   │   └── clients.js    ← Definición de las rutas de clients
│   └── controllers/
│       └── clients.js    ← Lógica de cada endpoint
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

### 5.2 `src/controllers/clients.js` — Lógica de negocio

```js
const pool = require('../db')

const listClients = async (req, res) => {
  const result = await pool.query('SELECT * FROM clients')
  res.status(200).json({ clients: result.rows })
}

const getClient = async (req, res) => {
  const { id } = req.params
  const result = await pool.query('SELECT * FROM clients WHERE id = $1', [id])
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Client not found' })
  }
  res.status(200).json({ client: result.rows[0] })
}

const createClient = async (req, res) => {
  const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body
  const result = await pool.query(
    `INSERT INTO clients
       (first_name, last_name, email, phone, birth_date, is_active, membership_type, balance)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [firstName, lastName, email, phone, birthDate, isActive, membershipType, balance]
  )
  res.status(201).json({ client: result.rows[0] })
}

const updateClient = async (req, res) => {
  const { id } = req.params
  const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body
  const result = await pool.query(
    `UPDATE clients
     SET first_name = $1, last_name = $2, email = $3, phone = $4,
         birth_date = $5, is_active = $6, membership_type = $7, balance = $8
     WHERE id = $9
     RETURNING *`,
    [firstName, lastName, email, phone, birthDate, isActive, membershipType, balance, id]
  )
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Client not found' })
  }
  res.status(200).json({ client: result.rows[0] })
}

const deleteClient = async (req, res) => {
  const { id } = req.params
  const result = await pool.query(
    'DELETE FROM clients WHERE id = $1 RETURNING *',
    [id]
  )
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Client not found' })
  }
  res.status(200).json({ message: 'Client deleted', client: result.rows[0] })
}

module.exports = {
  listClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
}
```

### 5.3 `src/routes/clients.js` — Definición de rutas

```js
const { Router } = require('express')
const {
  listClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
} = require('../controllers/clients')

const router = Router()

router.get('/', listClients)
router.get('/:id', getClient)
router.post('/', createClient)
router.put('/:id', updateClient)
router.delete('/:id', deleteClient)

module.exports = router
```

### 5.4 `index.js` final — Solo arranca el servidor

```js
const express = require('express')
const clientsRouter = require('./src/routes/clients')

const app = express()
const port = 3000

app.use(express.json())

// Montamos las rutas de clients en el path /clients
app.use('/clients', clientsRouter)

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`)
})
```

> Nota: al montar las rutas en `/clients`, los endpoints ahora son:
> - `GET /clients`
> - `POST /clients`
> - `GET /clients/:id`
> - etc.

---

> **Ejercicio:** Agrega el endpoint `PATCH /clients/:id/balance` que solo actualice el campo `balance` de un cliente. Decide en qué archivo va la lógica y en cuál va la ruta.

---

## Consolidando conceptos: `req.body`, `req.params` y `req.query`

A lo largo de este laboratorio usaste tres propiedades del objeto `req` sin que se explicara formalmente la diferencia entre ellas. Antes de continuar al siguiente laboratorio, vale la pena tenerlas claras:

| Propiedad | ¿De dónde viene? | Ejemplo |
|---|---|---|
| `req.body` | Del **cuerpo** de la petición — datos enviados en el body del request | `POST /clients` con JSON en el body |
| `req.params` | De los **segmentos dinámicos** de la URL, definidos con `:nombre` en la ruta | `GET /clients/:id` → `req.params.id` |
| `req.query` | De los **parámetros de búsqueda** al final de la URL, después del `?` | `GET /clients?membershipType=premium` → `req.query.membershipType` |

En código:

```js
// URL: GET /clients/5?membershipType=premium
// Body: { "balance": 200 }

req.params.id            // → "5"
req.query.membershipType // → "premium"
req.body.balance         // → 200
```

> **Importante:** `req.params` siempre devuelve strings, incluso si el valor parece un número. `"5"` no es lo mismo que `5` en JavaScript. Por eso en las queries de PostgreSQL usamos `$1` con el valor directo — el driver hace la conversión. Pero si necesitas operar el id como número en JavaScript, debes convertirlo explícitamente: `parseInt(req.params.id)`.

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

## Referencias para seguir aprendiendo

Estos temas van más allá del alcance de este laboratorio. Se tratarán en profundidad en otros laboratorios o puedes investigarlos por tu cuenta cuando tengas tiempo:

---

**Validación de datos de entrada** — *Ver: [Lab 02](./lab-02-validation.md)*
El servidor actualmente acepta cualquier body, incluso uno vacío o con datos inválidos. Las librerías `express-validator`, `zod` y `joi` permiten definir reglas y rechazar requests malformados antes de llegar a la base de datos.

---

**Manejo de errores centralizado**
En lugar de repetir el bloque `catch` en cada handler, Express permite un middleware especial de 4 parámetros `(err, req, res, next)` que captura todos los errores en un solo lugar. Busca: *"Express error handling middleware"*.

---

**PATCH — actualización parcial**
`PUT` reemplaza el recurso completo. `PATCH` solo modifica los campos que envías. El reto está en el SQL: ¿cómo construyes un `UPDATE` dinámico que solo toque las columnas que llegaron en el body?

---

**Paginación en el GET de listado**
Cuando hay miles de clientes, devolver todos de una sola vez es ineficiente. Investiga `LIMIT` y `OFFSET` en SQL, y cómo recibirlos desde la URL con `req.query` (ej: `GET /clients?page=2&limit=10`).
