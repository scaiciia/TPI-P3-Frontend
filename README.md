# TPI Programación III - FoodStore - Frontend

 - Nombre: Santiago Caiciia Massello
 - Comisión 11
 - [Repositorio Github](https://github.com/scaiciia/TPI-P3-Frontend)
 - [Enlace vídeo](https://drive.google.com/file/d/1ofvLKhBEPyNUCAfkxpyM9tfA8d5q-uSX/view?usp=sharing)

---

## 1. Descripción

Aplicación web de pedidos de comida desarrollada con **TypeScript + HTML5 + Tailwind CSS**. La capa de datos admite dos modos intercambiables: JSON locales (por defecto) o una API REST. Las páginas no cambian al alternar entre ambos.

Incluye los flujos de cliente y administrador:

- Login y registro de usuarios.
- Catálogo con búsqueda, filtro por categoría y ordenamiento.
- Detalle de producto y carrito persistente.
- Checkout con datos de entrega y creación de pedido.
- Historial de pedidos del cliente con detalle.
- Panel administrador con dashboard, CRUD de categorías y productos, y gestión de pedidos con cambio de estado.

## 2. Tecnologías

| Tecnología | Uso |
| --- | --- |
| TypeScript 5 | Tipado de todo el código |
| Vite 5 | Servidor de desarrollo y build |
| HTML5 / CSS3 | Estructura y estilos |
| Tailwind CSS 3 | Utilidades de estilo y diseño responsive |


## 3. Requisitos previos

- **Node.js 18 o superior**
- **npm 9 o superior**

## 4. Instalación y ejecución

```bash
cd frontend
npm install
npm run dev
```

Vite levanta la aplicación en `http://localhost:5173/`.

## 5. Estructura del proyecto

```text
frontend/
├── public/
│   ├── data/                 # JSON semilla
│   └── images/               # Imágenes locales
├── src/
│   ├── components/           # Modal y toast reutilizables
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── login/        # login.html + login.ts
│   │   │   └── register/     # register.html + register.ts
│   │   ├── store/
│   │   │   ├── home/         # home.html + home.ts
│   │   │   ├── productDetail/# productDetail.html + productDetail.ts
│   │   │   └── cart/         # cart.html + cart.ts
│   │   ├── client/orders/    # orders.html + orders.ts
│   │   └── admin/
│   │       ├── adminHome/    # adminHome.html + adminHome.ts
│   │       ├── categories/   # categories.html + categories.ts
│   │       ├── products/     # products.html + products.ts
│   │       └── orders/       # orders.html + orders.ts
│   ├── types/                # Tipos e interfaces del dominio
│   ├── utils/                # Auth, carrito, navegación, formato y configuración
│   │   └── data/             # Contrato DataSource + adaptadores JSON y API
│   ├── main.ts               # Guard de sesión/rol y comportamiento global
│   └── style.css             # Tailwind y componentes de estilo
├── index.html
├── tailwind.config.js
└── vite.config.ts
```

## 6. Credenciales de prueba

| Rol | Mail | Contraseña |
| --- | --- | --- |
| ADMIN | `admin@admin.com` | `123456` |
| USUARIO | `cliente@food.com` | `cliente123` |

También se puede crear una cuenta nueva desde **Registrarse**. En modo JSON, los usuarios registrados se guardan en `localStorage` y se mantienen disponibles entre recargas.

## 7. Navegación

La aplicación es **multipágina**: cada vista tiene su propio archivo HTML con su estructura completa y su propio archivo TypeScript para el comportamiento. La navegación se realiza mediante enlaces y `window.location.href` hacia esos archivos. El header, el sidebar y los formularios están escritos en el HTML de cada página. El TS solo consulta esos elementos, carga datos, renderiza las partes dinámicas y maneja eventos.

| Página | Archivo | Acceso |
| --- | --- | --- |
| Login | `src/pages/auth/login/login.html` | Público |
| Registro | `src/pages/auth/register/register.html` | Público |
| Catálogo | `src/pages/store/home/home.html` | ADMIN / USUARIO |
| Detalle de producto | `src/pages/store/productDetail/productDetail.html?id=:id` | ADMIN / USUARIO |
| Carrito | `src/pages/store/cart/cart.html` | USUARIO |
| Mis pedidos | `src/pages/client/orders/orders.html` | USUARIO |
| Dashboard | `src/pages/admin/adminHome/adminHome.html` | ADMIN |
| Categorías | `src/pages/admin/categories/categories.html` | ADMIN |
| Productos | `src/pages/admin/products/products.html` | ADMIN |
| Pedidos | `src/pages/admin/orders/orders.html` | ADMIN |

Al ingresar sin sesión se redirige a la página de login. Si el rol no tiene permiso para una vista, se redirige a la vista principal de su rol.

## 8. Datos y persistencia

La capa de acceso a datos está centralizada en `src/utils/data/` y expone un contrato único (`DataSource`) con dos implementaciones:

- `json.ts`: usa los JSON de `public/data/` y guarda las escrituras en `localStorage`. Es el modo por defecto.
- `api.ts`: usa `fetch()` contra una API REST y envía el token en `Authorization: Bearer`.
- `index.ts`: elige la implementación según `VITE_DATA_SOURCE`.

Las páginas importan siempre desde `utils/data`, no necesitan saber cuál está activa.

### 8.1. Modo JSON (por defecto)

Los datos semilla están en `public/data/`:

- `categorias.json` — 5 categorías (`id`, `nombre`, `descripcion`).
- `productos.json` — 19 productos; cada uno incluye la categoría anidada como objeto `categoria`.
- `usuarios.json` — 2 usuarios (1 ADMIN y 1 USUARIO).
- `pedidos.json` — 3 pedidos con estados `PENDIENTE`, `EN_PREPARACION` y `ENTREGADO`; cada detalle incluye el `producto` anidado y cada pedido incluye `usuarioDto`.

Los JSON usan el formato de objetos relacionados: `producto.categoria`, `pedido.detalles[].producto` y `pedido.usuarioDto`. Ese es el único formato admitido; los normalizadores no aceptan formatos anteriores.

En este modo:

- Las altas, modificaciones y bajas lógicas de categorías y productos se guardan en **`localStorage`** y sobreviven a las recargas y a la navegación entre páginas.
- Los usuarios registrados desde el formulario también se guardan en **`localStorage`**.
- Los pedidos nuevos y los cambios de estado de pedidos se guardan en **`localStorage`**.
- El carrito y la sesión también se guardan en `localStorage` (la sesión, sin la contraseña).

### 8.2. Modo API

Con `VITE_DATA_SOURCE=api`, todas las operaciones usan `fetch()` contra `VITE_API_URL` (por defecto `/api`). No hay fallback a los JSON: si la API falla, el error se muestra al usuario.

Variables de entorno (ver `.env.example`):

```env
VITE_DATA_SOURCE=json
VITE_API_URL=http://localhost:8080/api
```

Para usar la API durante el desarrollo:

```bash
VITE_DATA_SOURCE=api VITE_API_URL=http://localhost:8080/api npm run dev
```

La aplicación nunca descarga la lista de usuarios: en modo API delega la validación de credenciales y la emisión del token en el servidor.

## 9. Funcionalidades principales

### 9.1. Cliente

- Login y registro con validación de campos.
- Catálogo con búsqueda por nombre/descripción, filtro por categoría y orden por precio/nombre.
- Detalle de producto con stock, disponibilidad y cantidad.
- Carrito con control de cantidades limitado por stock, eliminación y vaciado.
- Checkout con teléfono, dirección y notas; elección de forma de pago.
- Creación de pedido con los productos del carrito y actualización del historial.
- Mis pedidos: filtro por estado y modal con detalle completo.

### 9.2. Administrador

- Dashboard con métricas de categorías, productos, pedidos y facturación.
- CRUD de categorías con baja lógica.
- CRUD de productos con categoría, precio, stock, disponibilidad e imagen; baja lógica.
- Gestión de pedidos: filtro por estado, detalle y cambio de estado.

## 10. Validaciones y reglas de negocio

- El mail es único entre los usuarios activos.
- El precio debe ser mayor a 0 y el stock mayor o igual a 0.
- No se pueden agregar más unidades que el stock disponible.
- Un producto no disponible o eliminado no puede comprarse.
- El checkout exige teléfono y dirección.
- Los formularios muestran mensajes de error junto al campo correspondiente.

## 11. Seguridad

El login ya no descarga la lista de usuarios: `login()` valida las credenciales y devuelve únicamente la sesión, sin contraseña. Aun así, en **modo JSON** la validación ocurre en el navegador y `public/data/usuarios.json` es público, por lo que ese modo es exclusivamente para demo y no implementa seguridad real.

En **modo API**, el backend valida las credenciales, emite el token y debe controlar los roles. La aplicación guarda la sesión y el token en `localStorage`. La validación de roles del lado del cliente es solo de interfaz y no reemplaza la autorización del servidor.

## 12. Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Chequeo de tipos y build de producción |
| `npm run preview` | Sirve el build de producción localmente |
