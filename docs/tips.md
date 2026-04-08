# Tips y buenas prácticas

Conceptos transversales que aplican a cualquier proyecto Node.js, no solo a los laboratorios de este curso. No es necesario memorizar todo antes de empezar — vuelve a este archivo cuando te encuentres con alguna de estas situaciones.

---

## Archivos y control de versiones

### `.env` — nunca lo subas a Git

El archivo `.env` contiene credenciales: contraseñas de base de datos, claves de API, tokens secretos. Si lo subes a GitHub, cualquier persona que vea el repositorio puede acceder a esas credenciales — incluso si luego lo borras, Git guarda el historial.

Por eso existe `.gitignore`: le dice a Git qué archivos ignorar.

```
# .gitignore
.env
node_modules/
```

---

### `.env.example` — sí súbelo

El problema de ignorar `.env` es que alguien que clone el repositorio no sabe qué variables necesita configurar. La solución es crear un `.env.example` con las mismas claves pero sin los valores reales:

```
# .env.example  ← este SÍ va a Git
DB_HOST=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASSWORD=
```

Cuando alguien clona el proyecto, copia ese archivo, lo renombra a `.env` y pone sus propios valores. Es una convención ampliamente adoptada.

> **Cuidado:** Revisa dos veces antes de hacer commit que estás subiendo `.env.example` y no `.env`. Son nombres muy parecidos.

---

### `node_modules` — nunca lo subas a Git

La carpeta `node_modules` puede pesar cientos de megabytes y contiene miles de archivos. No tiene sentido subirla porque se puede reconstruir completamente en cualquier momento con un solo comando:

```bash
npm install
```

npm lee el `package.json` e instala todo lo necesario. Por eso cuando clonas un repositorio de Node.js, lo primero que haces es ejecutar `npm install`.

---

### `package.json` vs `package-lock.json`

| Archivo | ¿Qué contiene? | ¿Se sube a Git? |
|---|---|---|
| `package.json` | Lista de dependencias con rangos de versión (`^1.2.3`) | Sí |
| `package-lock.json` | Versiones exactas de cada paquete instalado | Sí |

**Sube los dos.** El `package-lock.json` garantiza que todos los miembros del equipo instalen exactamente las mismas versiones, evitando el clásico "en mi máquina funciona".

---

### `dependencies` vs `devDependencies`

Al instalar un paquete, puedes indicarle a npm si es una dependencia de producción o solo de desarrollo:

```bash
npm install express          # → dependencies
npm install nodemon --save-dev   # → devDependencies
```

| | `dependencies` | `devDependencies` |
|---|---|---|
| **Qué va aquí** | Paquetes que el servidor necesita para funcionar | Paquetes que solo usas durante el desarrollo |
| **Ejemplos** | `express`, `pg`, `zod` | `nodemon`, linters, frameworks de testing |
| **En producción** | Se instalan | No se instalan (`npm install --omit=dev`) |

---

## Seguridad

### SQL injection — por qué usamos `$1, $2`

Imagina que construyes la query concatenando strings:

```js
// MAL — nunca hagas esto
const query = `SELECT * FROM clients WHERE email = '${req.body.email}'`
```

Si alguien envía como email el valor `' OR '1'='1`, la query resultante sería:

```sql
SELECT * FROM clients WHERE email = '' OR '1'='1'
```

Eso devuelve todos los clientes de la base de datos. Con variantes más agresivas, un atacante puede modificar o eliminar datos.

La solución son las **consultas parametrizadas**:

```js
// BIEN — el driver pg escapa los valores automáticamente
pool.query('SELECT * FROM clients WHERE email = $1', [req.body.email])
```

El driver `pg` trata el valor como dato, nunca como parte de la instrucción SQL. Es imposible inyectar código así.

---

### Nunca expongas el stack trace al cliente

Cuando un error no controlado llega al cliente, puede verse así:

```json
{
  "error": "relation \"clients\" does not exist\n    at Parser.parseErrorMessage (/app/node_modules/pg-protocol/src/parser.ts:369:69)\n    at Parser.handlePacket ..."
}
```

Ese mensaje le revela a quien lo lee la estructura interna del servidor, las rutas de los archivos y las versiones de los paquetes — información útil para un atacante.

La regla: logea el error completo en el servidor con `console.error(error)`, pero al cliente envíale solo un mensaje genérico:

```js
} catch (error) {
  console.error(error)                              // solo visible en el servidor
  res.status(500).json({ error: 'Internal server error' })  // genérico al cliente
}
```

---

## Convenciones de API REST

### Las rutas van en plural

```
GET /clients      ← bien
GET /client       ← mal
```

Un endpoint de listado devuelve una colección de recursos. La colección se nombra en plural. Aunque `GET /clients/1` devuelva uno solo, la colección sigue siendo `clients`.

---

### Las rutas van en minúsculas y con guiones

```
GET /clients/membership-types    ← bien
GET /clients/membershipTypes     ← mal
GET /clients/MembershipTypes     ← mal
```

Las URLs no son código JavaScript. La convención en HTTP es `kebab-case` (minúsculas separadas por guiones). El `camelCase` no tiene lugar en una URL.

---

### Respuestas JSON consistentes

Si en un endpoint devuelves `{ error: "..." }` cuando algo falla, usa siempre esa misma estructura en todos los endpoints. No mezcles:

```js
// Inconsistente — confunde al cliente que consume la API
res.json({ error: 'Client not found' })     // en unos endpoints
res.json({ message: 'Client not found' })   // en otros
res.json({ msg: 'Client not found' })       // en otros
```

Define una estructura y cúmplela en todo el proyecto:

```js
// Error siempre con "error"
res.status(404).json({ error: 'Client not found' })

// Éxito siempre con el nombre del recurso
res.status(200).json({ client: result.rows[0] })
res.status(200).json({ clients: result.rows })
```

---

## Docker

### `docker compose down` vs `docker compose down -v`

```bash
docker compose down        # detiene y elimina los contenedores — los datos persisten
docker compose down -v     # detiene, elimina los contenedores Y borra los volúmenes
```

La bandera `-v` borra los volúmenes, que es donde PostgreSQL guarda los datos. Úsala solo cuando quieras empezar desde cero — por ejemplo, si necesitas recrear la base de datos limpia. Si la usas por accidente, pierdes todos los datos que tenías.

---

### Por qué usar Docker para la base de datos en desarrollo

Instalar PostgreSQL directamente en tu máquina tiene problemas:

- Si trabajas en varios proyectos, pueden necesitar versiones distintas de PostgreSQL
- Configurarlo en cada máquina del equipo toma tiempo y genera inconsistencias
- Al terminar el proyecto, queda instalado y consumiendo recursos

Con Docker, la base de datos vive en un contenedor aislado. La versión, el puerto y la configuración quedan definidos en `docker-compose.yml`, que sí se sube a Git. Cualquier persona que clone el proyecto levanta la misma base de datos con un solo comando:

```bash
docker compose up -d
```

---

## Estructura del proyecto

### Separation of concerns — por qué separamos en carpetas

Tener todo en `index.js` funciona al principio, pero escala mal. Cuando necesitas encontrar la lógica del `PUT /clients`, ¿buscas en qué línea de un archivo de 300 líneas está?

La separación en `routes/`, `controllers/` y `db.js` tiene un principio detrás: cada archivo debe tener una sola responsabilidad.

| Archivo | Responsabilidad |
|---|---|
| `index.js` | Arrancar el servidor y registrar las rutas |
| `src/db.js` | Configurar y exportar la conexión a la base de datos |
| `src/routes/clients.js` | Definir qué verbo + path llama a qué función |
| `src/controllers/clients.js` | Contener la lógica de cada endpoint |
| `src/validators/clients.js` | Definir las reglas de validación |

Si en algún momento cambias la base de datos, solo tocas `db.js`. Si cambias una regla de validación, solo tocas el validator. El resto no se entera.

---

### `index.js` solo debe arrancar el servidor

Un `index.js` bien escrito es corto:

```js
require('dotenv').config()
const express = require('express')
const clientsRouter = require('./src/routes/clients')

const app = express()
app.use(express.json())
app.use('/clients', clientsRouter)

app.listen(3000, () => console.log('Servidor corriendo en http://localhost:3000'))
```

Si `index.js` tiene queries SQL, lógica de negocio o validaciones, algo está mal ubicado.

---

## Node.js

### `node --watch` vs `nodemon`

```bash
node --watch index.js   # recarga automática — incluido en Node.js desde v18
npx nodemon index.js    # recarga automática — paquete externo, más opciones
```

Para este curso usamos `node --watch` porque no requiere instalar nada extra. `nodemon` es la alternativa más popular en proyectos reales — permite configurar qué archivos vigilar, ignorar carpetas, etc. Son equivalentes para lo que hacemos aquí.

---

### Prefiere `const` sobre `let`

```js
const port = 3000      // no se reasigna → const
let count = 0          // se reasigna → let
```

Usa `const` por defecto. Si en algún momento el linter o el propio JavaScript te dice que necesitas `let`, cámbialo. El beneficio: cuando alguien lee `const`, sabe inmediatamente que ese valor no va a cambiar — reduce la carga mental de seguir el código.

Nunca uses `var`. Tiene comportamientos de scoping que generan bugs difíciles de detectar y fue reemplazado por `let` y `const` desde ES6 (2015).
