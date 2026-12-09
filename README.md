# Imango Cine

Aplicación web para la gestión y venta de entradas de un cine multisala: catálogo de películas y funciones, selección de butacas en tiempo real, compra de candy bar, sistema de fidelización, cupones, preventa, listas de espera y panel de administración con reportes.

## Funcionalidades

### Cliente

- **Compra como invitado o registrado.** Los invitados usan el inicio de sesión anónimo de Supabase, así que también tienen un identificador y sus órdenes quedan protegidas.
- **Registro** con correo, nombre, apellido, fecha de nacimiento, tipo de sangre, color de ojos, días de vacaciones y avatar.
- **Home** con las películas más vendidas en el hero, cartelera, preventa y próximos estrenos. Buscador con filtro por género (cada película puede tener varios).
- **Detalle de película** con puntuación promedio y reseñas con estrellas, visibles antes de comprar. Los próximos estrenos muestran "Avisarme" en lugar de "Ver horarios".
- **Compra en 4 pasos** (`/checkout`): horarios → butacas → comida → pago.
  - Mapa de butacas en **tiempo real**: si otra persona está eligiendo o ya compró un asiento, se bloquea al instante.
  - Butacas **VIP** (filas R, S y T) y **accesibles** (fila J), diferenciadas visualmente y con precio por tipo.
  - Candy bar: productos por categoría y combos de entrada + comida a precio fijo.
  - Cupones y descuento de primera compra; restricción de edad (+13 / +18) según la fecha de nacimiento.
  - Pago con puntos de fidelización o con crédito de la cuenta, combinables con otros métodos.
- **Entrada en PDF con QR**, que sirve tanto para la sala como para retirar el candy bar.
- **Mis entradas**: historial, y cancelación con crédito en la cuenta.
- **Mis películas**: historial visual con pósters, fechas y la calificación propia.
- **Fidelización**: puntos acumulados por compra, canje por entradas o candy bar e historial de canjes.
- **Proponer película**: cada cliente puede enviar una propuesta a la vez.
- **Lista de espera** para funciones agotadas, con notificación push cuando se libera una butaca y la posición visible en el perfil.
- **Reubicación**: si el cine cancela una función, el cliente recibe el crédito y puede reubicarse en otra función de la misma película.
- **Notificaciones** dentro de la app y push (Firebase Cloud Messaging).
- **PWA** instalable.

### Administrador (`/admin`)

- **Dashboard y reportes**: facturación por día y entradas vendidas, películas más vistas por semana y por mes, y producto del candy bar más vendido. Exportación a **PDF** y **Excel**.
- **Películas**: alta con póster, sinopsis, duración, clasificación, géneros, estreno y preventa configurable por película.
- **Funciones y salas**: formato (2D/3D/4D/5D) e idioma. La **sala se asigna automáticamente** según el formato y el horario libre, sin que dos funciones se solapen (con margen de 30 minutos entre una y otra).
- **Productos, categorías y combos** del candy bar.
- **Promociones**: cupón de primera compra con porcentaje configurable y cupones para mayores de 50 años.
- **Fidelización**: puntos que cuesta cada recompensa.
- **Propuestas de películas**: se aceptan (lleva al alta con los datos precargados) o se rechazan.
- **Listas de espera**: cantidad de personas en espera por función.
- **Cancelación de funciones** completas, con crédito automático a todos los compradores.
- **Roles y permisos configurables**: se crean roles que acceden solo a ciertas secciones (por ejemplo, solo reportes) y se asignan a usuarios.
- **Log de actividad**: quién creó, modificó o validó qué, con fecha y hora.

### Empleado (`/employee`)

- Validación de entradas y de retiro del candy bar por **lector de QR** o ingresando el **código a mano** si el lector falla.
- Una vez validado, el QR deja de funcionar.

## Diagrama de base de datos

```mermaid
erDiagram
    users {
        uuid id PK
        text email
        text first_name
        text last_name
        date birth_date
        text blood_type
        text eye_color
        smallint vacation_days
        text avatar
        user_role role
        timestamptz created_at
    }

    MOVIES {
        uuid id PK
        text title
        text slug UK
        text synopsis
        text poster
        int duration
        smallint age_restriction
        date released
        boolean is_active
        boolean presale_enabled
        smallint presale_days
        numeric presale_price
        timestamptz created_at
    }

    GENRES {
        uuid id PK
        text name UK
    }

    MOVIE_GENRES {
        uuid movie_id PK,FK
        uuid genre_id PK,FK
    }

    ROOMS {
        uuid id PK
        text name UK
        boolean is_active
    }

    SHOWTIMES {
        uuid id PK
        uuid movie_id FK
        uuid room_id FK
        timestamptz starts_at
        timestamptz ends_at
        timestamptz blocked_until
        showtime_format format
        showtime_language language
        numeric price
        boolean is_active
        uuid created_by FK
        timestamptz created_at
    }

    PRODUCT_CATEGORIES {
        uuid id PK
        text name UK
    }

    PRODUCTS {
        uuid id PK
        uuid category_id FK
        text name
        text description
        text image_url
        numeric price
        boolean is_available
        timestamptz created_at
    }

    COMBOS {
        uuid id PK
        text name
        text description
        text image_url
        combo_type type
        numeric price
        boolean includes_ticket
        boolean is_featured
        boolean is_available
        timestamptz created_at
    }

    COMBO_ITEMS {
        uuid combo_id PK,FK
        uuid product_id PK,FK
        smallint quantity
    }

    COUPONS {
        uuid id PK
        text name
        coupon_kind kind
        text code UK
        numeric discount_percent
        smallint older_than_age
        boolean is_active
        timestamptz starts_at
        timestamptz ends_at
    }

    COUPON_REDEMPTIONS {
        uuid id PK
        uuid coupon_id FK
        uuid user_id FK
        uuid order_id FK,UK
        timestamptz created_at
    }

    ORDERS {
        uuid id PK
        text code UK
        uuid user_id FK
        text guest_email
        uuid showtime_id FK
        uuid coupon_id FK
        numeric subtotal
        numeric discount_amount
        numeric credit_used
        numeric total
        text payment_method
        text payment_reference
        order_status status
        timestamptz tickets_validated_at
        uuid tickets_validated_by FK
        timestamptz candy_delivered_at
        uuid candy_delivered_by FK
        timestamptz cancelled_at
        timestamptz created_at
    }

    TICKETS {
        uuid id PK
        uuid order_id FK
        uuid showtime_id FK
        text seat_code
        seat_type seat_type
        numeric price
        ticket_status status
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        uuid combo_id FK
        smallint quantity
        numeric unit_price
    }

    SEAT_HOLDS {
        uuid showtime_id PK,FK
        text seat_code PK
        uuid session_id
        timestamptz expires_at
    }

    REWARDS {
        uuid id PK
        text name
        reward_type type
        uuid product_id FK
        integer points_cost
        boolean is_active
    }

    REWARD_REDEMPTIONS {
        uuid id PK
        uuid user_id FK
        uuid reward_id FK
        integer points_spent
        uuid used_order_id FK
        timestamptz created_at
    }

    LOYALTY_TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        integer points
        loyalty_tx_type type
        uuid order_id FK
        timestamptz created_at
    }

    CREDIT_TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        numeric amount
        credit_tx_type type
        uuid order_id FK
        timestamptz created_at
    }

    REVIEWS {
        uuid id PK
        uuid user_id FK
        uuid movie_id FK
        smallint rating
        text comment
        timestamptz created_at
    }

    MOVIE_ALERTS {
        uuid id PK
        uuid user_id FK
        uuid movie_id FK
        timestamptz notified_at
        timestamptz created_at
    }

    ACTIVITY_LOGS {
        uuid id PK
        uuid actor_id FK
        text actor_name
        text action
        text description
        jsonb metadata
        timestamptz created_at
    }

    APP_SETTINGS {
        text key PK
        text value
        text description
        timestamptz updated_at
    }

    MOVIES ||--o{ MOVIE_GENRES : has
    GENRES ||--o{ MOVIE_GENRES : "used in"
    MOVIES ||--o{ SHOWTIMES : "screened as"
    ROOMS ||--o{ SHOWTIMES : hosts
    PROFILES ||--o{ SHOWTIMES : creates

    SHOWTIMES ||--o{ TICKETS : sells
    SHOWTIMES ||--o{ ORDERS : "booked for"
    SHOWTIMES ||--o{ SEAT_HOLDS : "holds seats for"

    PROFILES ||--o{ ORDERS : places
    ORDERS ||--o{ TICKETS : contains
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o| COUPON_REDEMPTIONS : redeems
    COUPONS ||--o{ ORDERS : "applied to"
    COUPONS ||--o{ COUPON_REDEMPTIONS : "redeemed via"
    PROFILES ||--o{ COUPON_REDEMPTIONS : redeems

    PRODUCT_CATEGORIES ||--o{ PRODUCTS : groups
    PRODUCTS ||--o{ COMBO_ITEMS : "included in"
    COMBOS ||--o{ COMBO_ITEMS : includes
    PRODUCTS ||--o{ ORDER_ITEMS : "bought as"
    COMBOS ||--o{ ORDER_ITEMS : "bought as"
    PRODUCTS ||--o{ REWARDS : "redeemable as"

    PROFILES ||--o{ REWARD_REDEMPTIONS : redeems
    REWARDS ||--o{ REWARD_REDEMPTIONS : "redeemed via"
    ORDERS ||--o| REWARD_REDEMPTIONS : "used in"

    PROFILES ||--o{ LOYALTY_TRANSACTIONS : accrues
    ORDERS ||--o{ LOYALTY_TRANSACTIONS : generates

    PROFILES ||--o{ CREDIT_TRANSACTIONS : accrues
    ORDERS ||--o{ CREDIT_TRANSACTIONS : generates

    PROFILES ||--o{ REVIEWS : writes
    MOVIES ||--o{ REVIEWS : receives

    PROFILES ||--o{ MOVIE_ALERTS : subscribes
    MOVIES ||--o{ MOVIE_ALERTS : "alerted for"

    PROFILES ||--o{ ACTIVITY_LOGS : performs
```

## Capturas de pantalla

### Inicio

<img src="./public/images/home.png" />

### Inicio de sesión

<img src="./public/images/login.png" />

### Registro

<img src="./public/images/register.png" />

### Detalle de la película

<img src="./public/images/movie-detail.png" />

### Selección de dia y horario

<img src="./public/images/checkout-showtime.png" />

### Selección de asientos

<img src="./public/images/checkout-seats.png" />

### Selección de comida

<img src="./public/images/checkout-food.png" />

### Pago

<img src="./public/images/checkout-pay.png" />

### Listado de películas

<img src="./public/images/movies.png" />

### Creación de película

<img src="./public/images/create-movie.png" />

### Listado de productos

<img src="./public/images/products.png" />

### Creación de producto

<img src="./public/images/create-product.png" />
