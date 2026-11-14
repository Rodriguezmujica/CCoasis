-- =============================================================================
-- Centro Cristiano Oasis · Migración 021: Buzón Pastoral y Consejería
-- =============================================================================
-- Objetivo:
-- 1. Crear la tabla public.pastoral_messages para almacenar consultas, motivos
--    de oración, consejería y mensajes dirigidos a los pastores.
-- 2. Permitir inserciones tanto a visitantes anónimos (rol anon) como a usuarios
--    autenticados (rol authenticated), sin requerir inicio de sesión.
-- 3. Habilitar RLS estricto: la lectura (SELECT), actualización (UPDATE) y
--    eliminación (DELETE) quedan EXCLUSIVAMENTE restringidas a administradores
--    (pastores, verificado mediante public.is_admin()).
--    Ningún usuario común, alumno, maestro o tesorero puede leer mensajes de otros.
-- 4. Asignar los permisos (GRANT) mínimos y necesarios: anon solo puede INSERT;
--    authenticated puede INSERT y los admin gestionan bajo RLS.
--
-- Idempotente: se puede ejecutar varias veces sin error en el SQL Editor de Supabase.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLA public.pastoral_messages
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pastoral_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  visitor_name text,
  visitor_contact text,
  subject_category text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'atendido', 'archivado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.pastoral_messages IS
  'Mensajes y solicitudes confidenciales dirigidos a los pastores (consejería, oración, consultas).';

-- -----------------------------------------------------------------------------
-- 2. ÍNDICES DE RENDIMIENTO
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_pastoral_messages_status_created
  ON public.pastoral_messages (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pastoral_messages_sender
  ON public.pastoral_messages (sender_id)
  WHERE sender_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 3. TRIGGER DE ACTUALIZACIÓN AUTOMÁTICA (updated_at)
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_set_updated_at ON public.pastoral_messages;
CREATE TRIGGER trg_set_updated_at
  BEFORE UPDATE ON public.pastoral_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. SEGURIDAD: ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.pastoral_messages ENABLE ROW LEVEL SECURITY;

-- 4.1 Inserción libre para visitantes (anon) y usuarios autenticados
-- Se valida que el estado inicial sea 'pendiente' y que si se envía sender_id,
-- coincida con el usuario autenticado (evita suplantación).
DROP POLICY IF EXISTS "pastoral_messages_insert_policy" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_insert_policy"
  ON public.pastoral_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pendiente' AND
    (sender_id IS NULL OR sender_id = auth.uid())
  );

-- 4.2 Lectura EXCLUSIVA para administradores (pastores)
DROP POLICY IF EXISTS "pastoral_messages_admin_select" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_admin_select"
  ON public.pastoral_messages
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 4.3 Actualización EXCLUSIVA para administradores (para cambiar status a 'atendido', etc.)
DROP POLICY IF EXISTS "pastoral_messages_admin_update" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_admin_update"
  ON public.pastoral_messages
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4.4 Eliminación EXCLUSIVA para administradores
DROP POLICY IF EXISTS "pastoral_messages_admin_delete" ON public.pastoral_messages;
CREATE POLICY "pastoral_messages_admin_delete"
  ON public.pastoral_messages
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. PERMISOS DE API (GRANT)
-- -----------------------------------------------------------------------------
-- Rol 'anon': solo puede insertar, NUNCA consultar ni modificar
GRANT INSERT ON TABLE public.pastoral_messages TO anon;

-- Rol 'authenticated': puede insertar y (si es admin) consultar y actualizar
GRANT INSERT, SELECT, UPDATE, DELETE ON TABLE public.pastoral_messages TO authenticated;
