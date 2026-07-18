AREZ SUPABASE 6.0

Esta versión prepara el proyecto para conectarse con Supabase.

Incluye:
- @supabase/supabase-js instalado en package.json.
- src/lib/supabaseClient.js.
- .env.example.
- database/schema_supabase_6_0.sql.
- Tablas para productos, clientes, pedidos, favoritos, inventario y cupones.
- Políticas RLS básicas para seguridad de clientes.

Pasos:
1. Crear proyecto en Supabase.
2. Ir a SQL Editor.
3. Pegar y ejecutar database/schema_supabase_6_0.sql.
4. Ir a Project Settings > API.
5. Copiar Project URL y anon public key.
6. En Vercel > Settings > Environment Variables agregar:
   VITE_SUPABASE_URL
   VITE_SUPABASE_ANON_KEY
7. Redeploy.

Nota:
La interfaz todavía conserva fallback localStorage. La siguiente versión conectará las pantallas directamente a Supabase.
