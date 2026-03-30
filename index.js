// =============================================================================
// API REST - Registro de Clientes
// =============================================================================
// Este archivo es el punto de entrada de nuestra aplicación.
// Aquí vive todo: configuración del servidor, rutas y lógica.
// (Más adelante lo separaremos en carpetas y archivos distintos)
//
// CLASE 1 y 2 — Lo que hemos visto:
//   - Protocolo HTTP: el cliente hace un Request, el servidor responde con un Response
//   - Verbos HTTP: GET, POST, PUT, DELETE, PATCH
//   - Estructura de un Request: Start Line, Headers, Body
//   - Estructura de un Response: Start Line, Headers, Body
//   - HTTP Status Codes: 2xx éxito, 4xx error del cliente, 5xx error del servidor
// =============================================================================

// -----------------------------------------------------------------------------
// 1. IMPORTAR EXPRESS
// -----------------------------------------------------------------------------
// "require" es la forma de importar módulos en Node.js (CommonJS).
// Express es el framework que nos facilita crear un servidor HTTP.
const express = require('express')

// -----------------------------------------------------------------------------
// 2. CREAR LA APLICACIÓN EXPRESS
// -----------------------------------------------------------------------------
// app es el objeto principal. Con él definimos rutas y arrancamos el servidor.
const app = express()

// -----------------------------------------------------------------------------
// 3. DEFINIR EL PUERTO
// -----------------------------------------------------------------------------
// El puerto es el "canal" por donde el servidor escucha peticiones.
// En las imágenes de clase vimos que usamos el puerto 3000.
const port = 3000

// -----------------------------------------------------------------------------
// 4. MIDDLEWARE: express.json()
// -----------------------------------------------------------------------------
// Un middleware es una función que se ejecuta ANTES de llegar a la ruta.
// express.json() permite que Express pueda leer el Body de los requests
// cuando el cliente envía datos en formato JSON (Content-Type: application/json).
// Sin esta línea, req.body sería undefined.
app.use(express.json())

// -----------------------------------------------------------------------------
// 5. BASE DE DATOS SIMULADA (en memoria)
// -----------------------------------------------------------------------------
// Por ahora guardamos los clientes en un array en memoria RAM.
// Esto significa que al reiniciar el servidor los datos se pierden.
// En la siguiente etapa del laboratorio conectaremos a PostgreSQL.
//
// TODO: Reemplazar este array por una conexión real a PostgreSQL
const clients = []

// =============================================================================
// RUTAS (ENDPOINTS)
// =============================================================================
// Cada ruta combina: VERBO HTTP + PATH + función handler
// La función handler recibe dos objetos:
//   req (Request)  → lo que el cliente nos envía
//   res (Response) → lo que nosotros le respondemos al cliente

// -----------------------------------------------------------------------------
// GET / — Obtener todos los clientes
// -----------------------------------------------------------------------------
// Verbo GET: se usa para SOLICITAR/LEER un recurso (no modifica nada).
// Es idempotente: hacer la misma petición varias veces da el mismo resultado.
//
// Request esperado:
//   GET http://localhost:3000/
//
// Response:
//   Status 200 OK → todo salió bien, se retornan los datos
app.get('/', (req, res) => {
  // res.json() convierte el objeto a JSON y lo envía como respuesta.
  // Express automáticamente pone el header: Content-Type: application/json
  res.status(200).json({ clients })
})

// TODO: GET /:id — Obtener un cliente por su ID
// app.get('/:id', (req, res) => {
//   const { id } = req.params  // los :params se leen desde req.params
//   const client = clients.find(c => c.id === id)
//   if (!client) return res.status(404).json({ error: 'Client not found' })
//   res.status(200).json({ client })
// })

// -----------------------------------------------------------------------------
// POST / — Crear un nuevo cliente
// -----------------------------------------------------------------------------
// Verbo POST: se usa para CREAR un nuevo recurso.
// NO es idempotente: cada petición crea un recurso nuevo distinto.
//
// Request esperado:
//   POST http://localhost:3000/
//   Content-Type: application/json
//   Body:
//   {
//     "firstName": "Ana",
//     "lastName": "García",
//     "email": "ana.garcia@email.com",
//     "phone": "+51 999 123 456",
//     "birthDate": "1995-03-20",
//     "isActive": true,
//     "membershipType": "premium",
//     "balance": 150.00
//   }
//
// Response:
//   Status 201 Created → recurso creado exitosamente
//   Body: el recurso recién creado
app.post('/', (req, res) => {
  console.log('Creando cliente...')
  console.log('Body recibido:', req.body)

  // Desestructuración: extraemos las propiedades que nos interesan del body.
  // Tipos de datos que practicamos aquí:
  //   firstName, lastName, email, phone → string
  //   birthDate                         → string (formato ISO: "YYYY-MM-DD")
  //   isActive                          → boolean
  //   membershipType                    → string ("basic" | "premium" | "vip")
  //   balance                           → number (decimal)
  const { firstName, lastName, email, phone, birthDate, isActive, membershipType, balance } = req.body

  // Construimos el objeto que vamos a guardar
  const newClient = {
    firstName,
    lastName,
    email,
    phone,
    birthDate,
    isActive,
    membershipType,
    balance,
  }

  // Guardamos en nuestro "array-base de datos"
  // TODO: Reemplazar por un INSERT en PostgreSQL
  clients.push(newClient)

  // Respondemos con 201 Created y el cliente recién creado
  res.status(201).json({ client: newClient })
})

// TODO: PUT /:id — Actualizar un cliente completo
// Verbo PUT: reemplaza el recurso completo. Es idempotente.
// Status de éxito: 200 OK (retorna el recurso actualizado)
// app.put('/:id', (req, res) => { ... })

// TODO: DELETE /:id — Eliminar un cliente
// Verbo DELETE: elimina el recurso identificado por el ID. Es idempotente.
// Status de éxito: 200 OK o 204 No Content
// app.delete('/:id', (req, res) => { ... })

// TODO: PATCH /:id — Actualizar campos específicos de un cliente
// Verbo PATCH: modificación parcial, solo envías los campos a cambiar.
// Status de éxito: 200 OK

// =============================================================================
// 6. INICIAR EL SERVIDOR
// =============================================================================
// app.listen() pone el servidor a "escuchar" peticiones en el puerto indicado.
// El callback (función flecha) se ejecuta cuando el servidor arranca exitosamente.
app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`)
})
