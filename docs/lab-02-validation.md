# Laboratorio 02 — Validación de datos de entrada

**Prerequisito:** Haber completado el [Lab 01](./lab-01-api-rest.md). Tu proyecto debe tener la estructura de la Parte 5:

```
express-rest-lab/
├── index.js
├── src/
│   ├── db.js
│   ├── routes/
│   │   └── clients.js
│   └── controllers/
│       └── clients.js
├── .env
├── docker-compose.yml
└── package.json
```

---

## Conceptos previos

### `next()` y la cadena de middlewares

En el Lab 01 viste un middleware: `express.json()`. Lo registraste con `app.use()` y Express lo ejecutaba automáticamente antes de cada ruta para poder leer `req.body`.

Un middleware es simplemente una función con esta firma:

```js
function miMiddleware(req, res, next) {
  // hace algo con req o res...
  next() // le dice a Express: "terminé, pasa al siguiente"
}
```

La clave es `next`. Cuando un middleware llama a `next()`, Express continúa con la siguiente función en la cadena. Si no llama a `next()` — y en su lugar llama a `res.json()` — la cadena se corta ahí y el cliente recibe esa respuesta.

Esto es exactamente lo que hará un validador:

```js
router.post('/', validateClientBody, createClient)
//             ↑ middleware de validación  ↑ controller
```

- Si los datos son **válidos** → el validator llama a `next()` → Express ejecuta `createClient`
- Si los datos son **inválidos** → el validator llama a `res.status(400).json(...)` → `createClient` nunca se ejecuta

Puedes encadenar tantos middlewares como necesites en una ruta. Express los ejecuta en orden, de izquierda a derecha.

---

### ¿Qué es un schema?

Un schema es una definición formal de la forma que deben tener los datos: qué campos existen, de qué tipo es cada uno y qué reglas deben cumplir.

```js
// Este schema dice:
// - firstName debe ser un string no vacío
// - email debe tener formato de email válido
// - balance debe ser un número mayor o igual a 0
const clientSchema = z.object({
  firstName: z.string().min(1),
  email: z.string().email(),
  balance: z.number().min(0),
})
```

El schema actúa como un contrato: cualquier dato que no lo cumpla es rechazado antes de llegar al controller o a la base de datos. También funciona como documentación viva — leyendo el schema sabes exactamente qué espera ese endpoint.

---

### ¿Por qué respondemos con 400 y no con 500?

En el Lab 01 vimos que los status codes se dividen en rangos:

- `4xx` → el error lo cometió el **cliente** (envió algo mal)
- `5xx` → el error lo cometió el **servidor** (algo falló internamente)

Cuando un cliente envía un body con datos inválidos — un email malformado, un campo obligatorio vacío, un número negativo donde no debería haberlo — el problema no es del servidor. El servidor funcionó correctamente: recibió la petición, la evaluó y detectó que los datos no cumplen las reglas. **El error es del cliente.**

Por eso respondemos `400 Bad Request`: le estamos diciendo al cliente *"recibí tu petición, la entendí, pero los datos que me enviaste no son válidos"*.

Comparado con otros códigos del rango `4xx`:

| Código | Significado | Cuándo usarlo |
|--------|-------------|---------------|
| `400 Bad Request` | Los datos enviados son inválidos o mal formados | Validación fallida, formato incorrecto |
| `401 Unauthorized` | No estás autenticado | Falta token o credenciales |
| `403 Forbidden` | Estás autenticado pero no tienes permiso | Rol insuficiente |
| `404 Not Found` | El recurso no existe | `GET /clients/999` y no hay nadie con ese id |
| `409 Conflict` | El recurso ya existe | Email duplicado |

> **Regla práctica:** Si el cliente puede corregir el error cambiando lo que envió → `4xx`. Si el servidor explotó sin que el cliente hiciera nada malo → `5xx`.

---

## ¿Qué es la validación y por qué se hace?

Validar significa verificar que los datos que llegan al servidor tienen el formato, tipo y valores correctos **antes** de procesarlos.

Cuando un cliente hace un `POST /clients`, el servidor no sabe si quien envió la petición fue tu frontend, Postman, o alguien escribiendo directamente en la terminal. Cualquiera puede enviar cualquier cosa:

- Un `email` con formato inválido
- Un `balance` negativo
- Un campo obligatorio vacío o directamente ausente
- Un tipo de dato incorrecto (`"isActive": "si"` en lugar de `true`)

Si no validas, esos datos llegan a la base de datos — y ahí pueden ocurrir dos cosas: PostgreSQL los rechaza con un error críptico que se convierte en un `500` genérico para el cliente, o peor, los acepta y quedan guardados datos corruptos.

**La validación sirve para tres cosas:**
1. **Proteger la base de datos** de datos mal formados
2. **Dar respuestas útiles al cliente** — un `400 Bad Request` con exactamente qué campo falló, no un `500` genérico
3. **Documentar implícitamente el contrato** de la API — el schema de validación describe qué espera cada endpoint

---

## ¿Qué aprenderemos en este laboratorio?

Validar datos de entrada es una de las tareas más comunes en cualquier API REST. En el ecosistema Node.js existen varias librerías para hacerlo — no hay una única forma correcta.

En este laboratorio:
1. Demostraremos las **3 librerías más usadas** validando el mismo endpoint (`POST /clients`)
2. Compararemos pros y contras de cada una
3. **Elegiremos una** y la usaremos para validar todos los endpoints del proyecto

### Las 3 librerías

| | express-validator | zod | joi |
|---|---|---|---|
| **Estilo** | Middlewares encadenados en la ruta | Schema declarativo, parse explícito | Schema encadenado |
| **Integración con Express** | Nativa — diseñada para Express | Manual — requiere un wrapper | Manual — requiere un wrapper |
| **Mensajes de error** | Array detallado por campo | Objeto agrupado por campo | Array con path y mensaje |
| **TypeScript** | Soporte parcial | Excelente (inferencia automática de tipos) | Bueno |
| **Popularidad hoy** | Alta, proyectos Express tradicionales | Muy alta, crecimiento fuerte | Alta, ecosistema Hapi |
| **Curva de aprendizaje** | Baja | Baja-media | Baja-media |
| **Transformaciones** | Limitadas | Potentes (`.transform()`) | Potentes (`.normalize()`) |

### ¿Con cuál nos quedamos?

Usaremos **zod**. Razones:

- Es la más adoptada en proyectos Node.js nuevos a partir de 2023
- Su API es clara y consistente: defines el schema una vez, y de él se derivan tanto la validación como los tipos
- Permite transformar los datos durante la validación (por ejemplo, convertir un string a número)
- Si en el futuro migras a TypeScript, zod ya está lista — sin cambiar nada

> Esto no significa que las otras estén mal. `express-validator` es perfectamente válida en proyectos Express puros. `joi` tiene años de madurez detrás. El objetivo aquí es que conozcas las tres y entiendas por qué se elige una u otra.

---

## El problema: el servidor acepta cualquier cosa

Ahora mismo, si envías esto al `POST /clients`:

```json
{
  "firstName": "",
  "email": "esto-no-es-un-email",
  "birthDate": "ayer",
  "isActive": "tal vez",
  "membershipType": "platinum",
  "balance": -999
}
```

El servidor lo intenta guardar en la base de datos. Dependiendo del campo, PostgreSQL puede rechazarlo con un error — pero la respuesta que llega al cliente es un `500 Internal Server Error` genérico, sin decirle qué estuvo mal.

**La regla:** Nunca confiar en lo que envía el cliente. Validar en el servidor antes de tocar la base de datos, y devolver un `400 Bad Request` con un mensaje claro cuando los datos no son válidos.

---

## Parte 1 — Implementar PATCH /clients/:id/balance

En el Lab 01 este endpoint quedó como ejercicio. Lo implementamos ahora porque también necesitará validación.

### 1.1 Agregar la función en el controller

En `src/controllers/clients.js`, agrega esta función y expórtala:

```js
const updateBalance = async (req, res) => {
  try {
    const { id } = req.params
    const { balance } = req.body

    const result = await pool.query(
      'UPDATE clients SET balance = $1 WHERE id = $2 RETURNING *',
      [balance, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' })
    }

    res.status(200).json({ client: result.rows[0] })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

module.exports = {
  listClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  updateBalance,   // ← agregar aquí
}
```

### 1.2 Agregar la ruta

En `src/routes/clients.js`, importa `updateBalance` y agrega la ruta:

```js
const {
  listClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  updateBalance,   // ← agregar aquí
} = require('../controllers/clients')

// ...resto de rutas...
router.patch('/:id/balance', updateBalance)
```

**Prueba:**

```bash
curl -X PATCH http://localhost:3000/clients/1/balance \
  -H "Content-Type: application/json" \
  -d '{ "balance": 500 }'
# → 200 OK con el cliente actualizado
```

---

## Parte 2 — Tres librerías, un mismo problema

Vamos a validar el `POST /clients` con tres librerías distintas para que veas cómo funciona cada una. Luego elegirás una y la usarás para todos los endpoints.

### 2.1 Instalar las tres

```bash
npm install express-validator zod joi
```

Verifica que el servidor sigue arrancando sin errores:

```bash
npm run dev
# → Servidor corriendo en http://localhost:3000
```

---

### 2.2 Opción A — express-validator

`express-validator` es la más común en proyectos Express tradicionales. Las reglas se definen como un array de middlewares que se enchufan directamente en la ruta.

Modifica **temporalmente** el `POST` en `src/routes/clients.js`:

```js
const { body, validationResult } = require('express-validator')

const validatePost = [
  body('firstName').notEmpty().withMessage('firstName is required'),
  body('lastName').notEmpty().withMessage('lastName is required'),
  body('email').isEmail().withMessage('Invalid email format'),
  body('birthDate')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('birthDate must be YYYY-MM-DD'),
  body('isActive').isBoolean().withMessage('isActive must be true or false'),
  body('membershipType')
    .isIn(['basic', 'premium', 'vip'])
    .withMessage('membershipType must be basic, premium or vip'),
  body('balance').isFloat({ min: 0 }).withMessage('balance must be >= 0'),
]

router.post('/', validatePost, (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() })
  }
  next()
}, createClient)
```

**Prueba con body inválido:**

```bash
curl -X POST http://localhost:3000/clients \
  -H "Content-Type: application/json" \
  -d '{ "email": "no-es-email", "balance": -50, "membershipType": "gold" }'
```

Respuesta esperada — `400 Bad Request`:

```json
{
  "errors": [
    { "msg": "firstName is required", "path": "firstName", ... },
    { "msg": "Invalid email format", "path": "email", ... },
    { "msg": "balance must be >= 0", "path": "balance", ... },
    { "msg": "membershipType must be basic, premium or vip", "path": "membershipType", ... }
  ]
}
```

Nota cómo devuelve todos los errores a la vez, no solo el primero.

---

### 2.3 Opción B — zod

`zod` es schema-first: defines la forma esperada del dato como un esquema, y luego lo parseas. Es más moderno y tiene excelente soporte para TypeScript.

Reemplaza **temporalmente** el `POST` en `src/routes/clients.js`:

```js
const { z } = require('zod')

const clientSchema = z.object({
  firstName: z.string().min(1, 'firstName is required'),
  lastName: z.string().min(1, 'lastName is required'),
  email: z.string().email('Invalid email format'),
  phone: z.string().optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'birthDate must be YYYY-MM-DD'),
  isActive: z.boolean(),
  membershipType: z.enum(['basic', 'premium', 'vip']),
  balance: z.number().min(0, 'balance must be >= 0'),
})

router.post('/', (req, res, next) => {
  const result = clientSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: result.error.flatten().fieldErrors })
  }
  req.body = result.data
  next()
}, createClient)
```

**Prueba con el mismo body inválido** y compara la respuesta con la de `express-validator`. El formato es diferente:

```json
{
  "errors": {
    "email": ["Invalid email format"],
    "balance": ["balance must be >= 0"],
    "membershipType": ["Invalid enum value. Expected 'basic' | 'premium' | 'vip', received 'gold'"]
  }
}
```

---

### 2.4 Opción C — joi

`joi` lleva muchos años en el ecosistema Node.js. La API es similar a zod pero con una sintaxis diferente.

Reemplaza **temporalmente** el `POST` en `src/routes/clients.js`:

```js
const Joi = require('joi')

const clientSchema = Joi.object({
  firstName: Joi.string().min(1).required(),
  lastName: Joi.string().min(1).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().optional(),
  birthDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required(),
  isActive: Joi.boolean().required(),
  membershipType: Joi.string().valid('basic', 'premium', 'vip').required(),
  balance: Joi.number().min(0).required(),
})

router.post('/', (req, res, next) => {
  const { error } = clientSchema.validate(req.body, { abortEarly: false })
  if (error) {
    return res.status(400).json({
      errors: error.details.map(d => ({ field: d.path[0], message: d.message }))
    })
  }
  next()
}, createClient)
```

**Prueba nuevamente** con el body inválido y observa el formato de respuesta de joi.

---

### 2.5 Comparación

| | express-validator | zod | joi |
|---|---|---|---|
| Estilo | Middlewares encadenados | Schema declarativo | Schema encadenado |
| Integración con Express | Nativa | Manual | Manual |
| Formato de errores | Array con detalle por campo | Objeto agrupado por campo | Array con path y mensaje |
| TypeScript | Parcial | Excelente (nativo) | Bueno |
| Popularidad actual | Alta | Muy alta | Alta |

**Elige una y borra el código temporal del POST.** En el resto de este laboratorio usaremos **zod** como referencia — si elegiste otra, adapta los ejemplos.

---

## Parte 3 — Extraer las validaciones a su propio archivo

Las validaciones mezcladas en las rutas las hacen difíciles de leer y de reutilizar. La convención es moverlas a una carpeta `src/validators/`.

### 3.1 Crear el archivo

```bash
mkdir src/validators
touch src/validators/clients.js
```

Verifica que el servidor sigue corriendo:

```bash
npm run dev
```

### 3.2 Escribir los schemas y el middleware reutilizable

En `src/validators/clients.js`:

```js
const { z } = require('zod')

// Schema para validar el parámetro :id en la URL
const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'id must be a positive integer'),
})

// Schema para el body de POST y PUT (cliente completo)
const clientBodySchema = z.object({
  firstName: z.string().min(1, 'firstName is required'),
  lastName: z.string().min(1, 'lastName is required'),
  email: z.string().email('Invalid email format'),
  phone: z.string().optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'birthDate must be YYYY-MM-DD'),
  isActive: z.boolean(),
  membershipType: z.enum(['basic', 'premium', 'vip']),
  balance: z.number().min(0, 'balance must be >= 0'),
})

// Schema para el body de PATCH /balance
const balanceBodySchema = z.object({
  balance: z.number().min(0, 'balance must be >= 0'),
})

// Función reutilizable que devuelve un middleware de validación
// source indica de dónde leer los datos: 'body' o 'params'
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source])
    if (!result.success) {
      return res.status(400).json({ errors: result.error.flatten().fieldErrors })
    }
    req[source] = result.data
    next()
  }
}

module.exports = {
  validateId: validate(idParamSchema, 'params'),
  validateClientBody: validate(clientBodySchema),
  validateBalanceBody: validate(balanceBodySchema),
}
```

Guarda y verifica que el servidor sigue corriendo sin errores.

---

## Parte 4 — Aplicar validaciones a todos los endpoints

### 4.1 Actualizar las rutas

Reemplaza el contenido de `src/routes/clients.js`:

```js
const { Router } = require('express')
const {
  validateId,
  validateClientBody,
  validateBalanceBody,
} = require('../validators/clients')
const {
  listClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  updateBalance,
} = require('../controllers/clients')

const router = Router()

router.get('/', listClients)
router.get('/:id', validateId, getClient)
router.post('/', validateClientBody, createClient)
router.put('/:id', validateId, validateClientBody, updateClient)
router.delete('/:id', validateId, deleteClient)
router.patch('/:id/balance', validateId, validateBalanceBody, updateBalance)

module.exports = router
```

> Nota cómo las rutas quedan limpias: primero el middleware de validación, luego el controller. Si la validación falla, el controller nunca se ejecuta.

Guarda y verifica que el servidor arranca sin errores.

---

### 4.2 Probar cada endpoint

**GET /clients/:id**

```bash
# id inválido → 400
curl http://localhost:3000/clients/abc

# id que no existe → 404
curl http://localhost:3000/clients/999

# id válido → 200
curl http://localhost:3000/clients/1
```

---

**POST /clients**

```bash
# Body inválido → 400
curl -X POST http://localhost:3000/clients \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "",
    "email": "no-es-email",
    "birthDate": "ayer",
    "isActive": "tal vez",
    "membershipType": "platinum",
    "balance": -100
  }'

# Body válido → 201
curl -X POST http://localhost:3000/clients \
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

---

**PUT /clients/:id**

```bash
# id inválido → 400
curl -X PUT http://localhost:3000/clients/abc \
  -H "Content-Type: application/json" \
  -d '{ "firstName": "Ana", "lastName": "García", "email": "ana@email.com", "birthDate": "1995-03-20", "isActive": true, "membershipType": "basic", "balance": 0 }'

# Body inválido → 400
curl -X PUT http://localhost:3000/clients/1 \
  -H "Content-Type: application/json" \
  -d '{ "email": "no-es-email" }'

# Válido → 200
curl -X PUT http://localhost:3000/clients/1 \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Ana",
    "lastName": "García",
    "email": "ana.garcia@email.com",
    "birthDate": "1995-03-20",
    "isActive": true,
    "membershipType": "vip",
    "balance": 200.00
  }'
```

---

**DELETE /clients/:id**

```bash
# id inválido → 400
curl -X DELETE http://localhost:3000/clients/abc

# id que no existe → 404
curl -X DELETE http://localhost:3000/clients/999

# Válido → 200
curl -X DELETE http://localhost:3000/clients/1
```

---

**PATCH /clients/:id/balance**

```bash
# balance negativo → 400
curl -X PATCH http://localhost:3000/clients/1/balance \
  -H "Content-Type: application/json" \
  -d '{ "balance": -50 }'

# balance como string → 400
curl -X PATCH http://localhost:3000/clients/1/balance \
  -H "Content-Type: application/json" \
  -d '{ "balance": "mucho" }'

# Válido → 200
curl -X PATCH http://localhost:3000/clients/1/balance \
  -H "Content-Type: application/json" \
  -d '{ "balance": 300 }'
```

---

## Estado final del proyecto

```
express-rest-lab/
├── index.js
├── src/
│   ├── db.js
│   ├── validators/
│   │   └── clients.js     ← schemas + función validate()
│   ├── routes/
│   │   └── clients.js     ← rutas limpias con middlewares de validación
│   └── controllers/
│       └── clients.js     ← lógica de negocio sin validación mezclada
├── .env
├── docker-compose.yml
└── package.json
```

---

> **Ejercicio:** El endpoint `GET /clients` actualmente devuelve todos los clientes sin filtro. Agrega soporte para `GET /clients?membershipType=premium` usando `req.query`. Valida que el valor de `membershipType`, si se envía, sea uno de los valores permitidos. ¿En qué archivo agregas esa validación?

---

## Referencias para seguir aprendiendo

- **Manejo de errores centralizado** — En lugar de `try/catch` en cada controller, Express permite un middleware global `(err, req, res, next)` que centraliza todos los errores. Busca: *"Express error handling middleware"*.
- **Sanitización** — Además de validar, se pueden limpiar los datos (recortar espacios, normalizar el email a lowercase). `zod` lo permite con `.transform()`.
- **Autenticación y autorización** — JWT, cookies de sesión, middlewares de autenticación.
