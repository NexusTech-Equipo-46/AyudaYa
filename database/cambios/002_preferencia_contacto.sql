-- Accesibilidad: cómo prefiere que la contacten quien pide ayuda.
-- Una persona sorda o hipoacúsica no puede atender una llamada, así que puede
-- elegir mensaje de texto o WhatsApp. Las solicitudes existentes quedan en 'llamada'.
--
-- Aplicar una vez con el usuario dueño de la base, ANTES de desplegar el código
-- que lee esta columna. Idempotente.

ALTER TABLE solicitud_contacto
    ADD COLUMN IF NOT EXISTS preferencia_contacto text NOT NULL DEFAULT 'llamada';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_solicitud_contacto_preferencia'
    ) THEN
        ALTER TABLE solicitud_contacto
            ADD CONSTRAINT ck_solicitud_contacto_preferencia CHECK (
                preferencia_contacto IN ('llamada', 'mensaje', 'whatsapp')
            );
    END IF;
END
$$;
