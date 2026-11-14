-- =============================================================================
-- Centro Cristiano Oasis · Migración 022: Sistema de Delegados Pastorales
-- =============================================================================
-- Objetivo:
-- 1. Crear la tabla public.pastoral_delegates para delegar dinámicamente el acceso
--    al buzón pastoral y de consejería sin necesidad de modificar código.
-- 2. Habilitar RLS en public.pastoral_delegates para que solo administradores o
--    pastores autorizados puedan gestionar los delegados.
-- 3. Crear la función SECURITY DEFINER public.is_pastoral_authorized() que valida:
--    a) Si el email del usuario autenticado coincide con los pastores principales por defecto.
--    b) O si el auth.uid() / email del usuario está registrado en public.pastoral_delegates.
-- 4. Actualizar las políticas de SELECT, UPDATE y DELETE de public.pastoral_messages
--    para restringir el acceso exclusivamente a los pastores autorizados.
--    Ningún administrador genérico (is_admin()) que no sea pastor o delegado podrá
--    leer ni gestionar los mensajes de consejería.
--
-- Idempotente: se puede ejecutar varias veces sin error en el SQL Editor de Supabase.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLA public.pastoral_delegates
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pastoral_delegates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.pastoral_delegates IS
  'Personas autorizadas por los pastores principales para leer y atender mensajes confidenciales del buzón pastoral.';

-- Índices de consulta rápida
CREATE INDEX IF NOT EXISTS idx_pastoral_delegates_user_id
  ON public.pastoral_delegates (user_id);

CREATE INDEX IF NOT EXISTS idx_pastoral_delegates_email
  ON public.pastoral_delegates (lower(email));

-- -----------------------------------------------------------------------------
-- 2. FUNCIÓN DE SEGURIDAD: public.is_pastoral_authorized()
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_pastoral_authorized()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    auth.uid() IS NOT NULL AND (
      -- a) Correo del usuario coincide con los pastores principales por defecto
      lower(COALESCE(auth.jwt() ->> 'email', '')) IN (
        'pastor@ccoasis.com',
        'pastora@ccoasis.com'
      )
      OR
      -- b) El auth.uid() o el email está registrado en la tabla pastoral_delegates
      EXISTS (
        SELECT 1
        FROM public.pastoral_delegates pd
        WHERE pd.user_id = auth.uid()
           OR lower(pd.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
      )
    )
  );
$$;

COMMENT ON FUNCTION public.is_pastoral_authorized() IS
  'Comprueba si el usuario autenticado actual es pastor principal o delegado pastoral autorizado (privacidad estricta para pastoral_messages).';

-- -----------------------------------------------------------------------------
-- 3. SEGURIDAD RLS EN public.pastoral_delegates
-- -----------------------------------------------------------------------------
ALTER TABLE public.pastoral_delegates ENABLE ROW LEVEL SECURITY;

-- 3.1 Lectura: administradores o personas autorizadas pastoralmente
DROP POLICY IF EXISTS "pastoral_delegates_select_policy" ON public.pastoral_delegates;
CREATE POLICY "pastoral_delegates_select_policy"
  ON public.pastoral_delegates
  FOR SELECT
  TO authenticated
  USING (public.is_admin() OR public.is_pastoral_authorized());

-- 3.2 Inserción: solo administradores o pastores autorizados
DROP POLICY IF EXISTS "pastoral_delegates_insert_policy" ON public.pastoral_delegates;
CREATE POLICY "pastoral_delegates_insert_policy"
  ON public.pastoral_delegates
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() OR public.is_pastoral_authorized());

-- 3.3 Actualización: solo administradores o pastores autorizados
DROP POLICY IF EXISTS "pastoral_delegates_update_policy" ON public.pastoral_delegates;
CREATE POLICY "pastoral_delegates_update_policy"
  ON public.pastoral_delegates
  FOR UPDATE
  TO authenticated
  USING (public.is_admin() OR public.is_pastoral_authorized())
  WITH CHECK (public.is_admin() OR public.is_pastoral_authorized());

-- 3.4 Eliminación: solo administradores o pastores autorizados
DROP POLICY IF EXISTS "pastoral_delegates_delete_policy" ON public.pastoral_delegates;
CREATE POLICY "pastoral_delegates_delete_policy"
  ON public.pastoral_delegates
  FOR DELETE
  TO authenticated
  USING (public.is_admin() OR public.is_pastoral_authorized());

-- -----------------------------------------------------------------------------
-- 4. ACTUALIZACIÓN DE POLÍTICAS EN public.pastoral_messages
-- -----------------------------------------------------------------------------
-- Restricción ultra-privada: Ningún administrador genérico (is_admin()) que no
-- sea pastor principal o delegado autorizado podrá leer ni gestionar mensajes.

DROP POLICY IF EXISTS "pastoral_messages_admin_select" ON public.pastoral_messages;
DROP POLICY IF EXISTS "pastoral_messages_pastoral_select" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_pastoral_select"
  ON public.pastoral_messages
  FOR SELECT
  TO authenticated
  USING (public.is_pastoral_authorized());

DROP POLICY IF EXISTS "pastoral_messages_admin_update" ON public.pastoral_messages;
DROP POLICY IF EXISTS "pastoral_messages_pastoral_update" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_pastoral_update"
  ON public.pastoral_messages
  FOR UPDATE
  TO authenticated
  USING (public.is_pastoral_authorized())
  WITH CHECK (public.is_pastoral_authorized());

DROP POLICY IF EXISTS "pastoral_messages_admin_delete" ON public.pastoral_messages;
DROP POLICY IF EXISTS "pastoral_messages_pastoral_delete" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_pastoral_delete"
  ON public.pastoral_messages
  FOR DELETE
  TO authenticated
  USING (public.is_pastoral_authorized());

-- -----------------------------------------------------------------------------
-- 5. PERMISOS DE API (GRANT)
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE public.pastoral_delegates FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.pastoral_delegates TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. EJEMPLO / INICIALIZACIÓN SEGURA DE PASTORES PRINCIPALES
-- -----------------------------------------------------------------------------
-- Para registrar delegados o pastores existentes en auth.users, ejecuta en el SQL Editor:
--
-- INSERT INTO public.pastoral_delegates (user_id, email)
-- SELECT id, email
-- FROM auth.users
-- WHERE email IN ('pastor@ccoasis.com', 'pastora@ccoasis.com')
-- ON CONFLICT (user_id) DO NOTHING;
