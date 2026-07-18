AREZ PLATFORM 3.0 - BASE DE DATOS REAL

Esta versión prepara la plataforma para dejar de depender del navegador.

Incluye:
- Estructura lista para conectar Supabase.
- Archivo database/schema.sql con tablas:
  - products
  - customers
  - orders
  - order_items
  - inventory_movements
  - admin_users
- Archivo .env.example para variables de Supabase y Mercado Pago.
- Mantiene tienda, carrito, WhatsApp y panel demo actual.

IMPORTANTE:
Esta versión todavía funciona como la anterior visualmente.
El siguiente paso técnico es crear una cuenta en Supabase y pegar:
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY

Después se conecta el código al backend real.
