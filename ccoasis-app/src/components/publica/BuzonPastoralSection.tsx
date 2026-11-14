import React, { useId, useReducer, useRef, useState } from 'react';
import { Mail, Send, CheckCircle, AlertCircle, Loader, MessageSquareHeart } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
type Motivo = 'consejeria' | 'oracion' | 'consulta_espiritual' | 'otro';

interface FormState {
  nombre: string;
  contacto: string;
  motivo: Motivo;
  mensaje: string;
}

type UIState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success' }
  | { status: 'error'; message: string };

type Action =
  | { type: 'SET_FIELD'; field: keyof FormState; value: string }
  | { type: 'RESET' };

const INITIAL_FORM: FormState = {
  nombre: '',
  contacto: '',
  motivo: 'consejeria',
  mensaje: '',
};

function formReducer(state: FormState, action: Action): FormState {
  if (action.type === 'SET_FIELD') {
    return { ...state, [action.field]: action.value };
  }
  return INITIAL_FORM;
}

// ---------------------------------------------------------------------------
// Opciones del desplegable
// ---------------------------------------------------------------------------
const MOTIVOS: { value: Motivo; label: string }[] = [
  { value: 'consejeria', label: 'Consejería' },
  { value: 'oracion', label: 'Oración' },
  { value: 'consulta_espiritual', label: 'Consulta espiritual' },
  { value: 'otro', label: 'Otro' },
];

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
interface BuzonPastoralSectionProps {
  /** Dirección de correo de la iglesia (opcional, para contacto alternativo) */
  contactEmail?: string;
}

export const BuzonPastoralSection: React.FC<BuzonPastoralSectionProps> = ({
  contactEmail: _contactEmail = '',
}) => {
  const uid = useId();
  const [form, dispatch] = useReducer(formReducer, INITIAL_FORM);
  const [ui, setUi] = useState<UIState>({ status: 'idle' });
  const successRef = useRef<HTMLDivElement>(null);

  // -------------------------------------------------------------------------
  // Validación mínima
  // -------------------------------------------------------------------------
  const mensajeVacio = form.mensaje.trim().length === 0;
  const mensajeMuyCorto = form.mensaje.trim().length < 10;

  // -------------------------------------------------------------------------
  // Envío a Supabase (tabla pastoral_messages)
  // -------------------------------------------------------------------------
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (mensajeVacio || mensajeMuyCorto) return;

    setUi({ status: 'loading' });

    try {
      if (!isSupabaseConfigured) {
        throw new Error('El servicio de conexión no está disponible.');
      }

      const motivoLabel =
        MOTIVOS.find((m) => m.value === form.motivo)?.label ?? form.motivo;

      const { error: insertError } = await supabase
        .from('pastoral_messages')
        .insert({
          visitor_name: form.nombre.trim() || null,
          visitor_contact: form.contacto.trim() || null,
          subject_category: motivoLabel,
          message: form.mensaje.trim(),
          status: 'pendiente',
        });

      if (insertError) {
        console.error('Error al guardar mensaje pastoral en Supabase:', insertError);
        throw insertError;
      }

      setUi({ status: 'success' });
      dispatch({ type: 'RESET' });
      setTimeout(() => successRef.current?.focus(), 100);
    } catch (err: unknown) {
      console.error('Error al enviar mensaje pastoral:', err);
      setUi({
        status: 'error',
        message:
          'No se pudo enviar tu mensaje en este momento. Por favor, verifica tu conexión o contáctanos por WhatsApp o en nuestro próximo culto.',
      });
    }
  };

  const handleReset = () => {
    setUi({ status: 'idle' });
    dispatch({ type: 'RESET' });
  };

  // -------------------------------------------------------------------------
  // Render: estado de éxito
  // -------------------------------------------------------------------------
  if (ui.status === 'success') {
    return (
      <section
        id="buzon-pastoral"
        aria-labelledby="buzon-pastoral-heading"
        className="max-w-6xl mx-auto px-4 pt-8 sm:pt-10 scroll-mt-28"
      >
        <div
          ref={successRef}
          tabIndex={-1}
          className="bg-white border border-[#d4d7dc] rounded-[16px] p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-4 outline-none"
          role="status"
          aria-live="polite"
        >
          <span className="w-14 h-14 rounded-full bg-[#e3f5e9] text-[#2f7d4f] inline-flex items-center justify-center">
            <CheckCircle className="w-8 h-8" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold text-[#1a1a1a]">
              ¡Mensaje enviado con éxito a los pastores!
            </h3>
            <p className="mt-1.5 text-sm sm:text-base text-[#4a4f57] leading-relaxed max-w-sm mx-auto">
              Hemos recibido tu consulta de forma confidencial. Los pastores la
              revisarán con dedicación y se pondrán en contacto contigo si nos
              facilitaste un medio de respuesta. ¡Gracias por tu confianza!
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-5 py-2 rounded-full border border-[#767b83] bg-white hover:bg-[#ebedef] text-[#1a1a1a] text-sm font-bold inline-flex items-center gap-2 transition-colors"
          >
            Enviar otro mensaje
          </button>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // Render: formulario
  // -------------------------------------------------------------------------
  return (
    <section
      id="buzon-pastoral"
      aria-labelledby="buzon-pastoral-heading"
      className="max-w-6xl mx-auto px-4 pt-8 sm:pt-10 scroll-mt-28"
    >
      {/* Cabecera de sección */}
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-9 h-9 rounded-[10px] bg-[#f6e6ef] text-[#7a2f5a] inline-flex items-center justify-center flex-shrink-0">
          <MessageSquareHeart className="w-5 h-5" aria-hidden="true" />
        </span>
        <h2
          id="buzon-pastoral-heading"
          className="text-xl sm:text-2xl font-extrabold text-[#1a1a1a]"
        >
          Escribir a los Pastores · Consejería Confidencial
        </h2>
      </div>

      <div className="bg-white border border-[#d4d7dc] rounded-[16px] shadow-sm overflow-hidden">
        {/* Franja descriptiva */}
        <div className="bg-[#f6e6ef] border-b border-[#d4d7dc] px-5 sm:px-6 py-4">
          <div className="flex items-start gap-3">
            <Mail
              className="w-5 h-5 text-[#7a2f5a] flex-shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-sm sm:text-base text-[#4a4f57] leading-relaxed">
              <p>
                Por favor,{' '}
                <strong className="text-[#1a1a1a]">indica tu nombre y una vía de contacto</strong>{' '}
                para que los pastores puedan responderte y brindarte un acompañamiento
                personal. La consejería pastoral es siempre más cercana y efectiva cuando
                sabemos con quién hablamos. Todo lo tratado es estrictamente confidencial.
              </p>
            </div>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-5">
          {/* Fila 1: Nombre y Contacto en 1 col (móvil) / 2 col (sm+) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {/* Nombre */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`${uid}-nombre`}
                className="text-sm font-semibold text-[#1a1a1a]"
              >
                Nombre <span className="font-normal text-[#4a4f57]">(para dirigirnos a ti)</span>
              </label>
              <input
                id={`${uid}-nombre`}
                type="text"
                autoComplete="name"
                value={form.nombre}
                onChange={(e) =>
                  dispatch({ type: 'SET_FIELD', field: 'nombre', value: e.target.value })
                }
                placeholder="Tu nombre y apellidos o de pila"
                className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#767b83] bg-white text-[#1a1a1a] text-base placeholder:text-[#767b83] focus:outline-none focus:ring-2 focus:ring-[#0e7c86] focus:ring-offset-2 transition-shadow"
              />
            </div>

            {/* Contacto */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`${uid}-contacto`}
                className="text-sm font-semibold text-[#1a1a1a]"
              >
                Teléfono o correo de contacto{' '}
                <span className="font-normal text-[#4a4f57]">(para responderte)</span>
              </label>
              <input
                id={`${uid}-contacto`}
                type="text"
                autoComplete="email"
                inputMode="email"
                value={form.contacto}
                onChange={(e) =>
                  dispatch({ type: 'SET_FIELD', field: 'contacto', value: e.target.value })
                }
                placeholder="Teléfono o correo electrónico"
                className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#767b83] bg-white text-[#1a1a1a] text-base placeholder:text-[#767b83] focus:outline-none focus:ring-2 focus:ring-[#0e7c86] focus:ring-offset-2 transition-shadow"
              />
            </div>
          </div>

          {/* Motivo */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${uid}-motivo`}
              className="text-sm font-semibold text-[#1a1a1a]"
            >
              Motivo <span aria-hidden="true" className="text-[#9b1c1c]">*</span>
              <span className="sr-only">(obligatorio)</span>
            </label>
            <div className="relative">
              <select
                id={`${uid}-motivo`}
                required
                value={form.motivo}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_FIELD',
                    field: 'motivo',
                    value: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 pr-10 rounded-[10px] border border-[#767b83] bg-white text-[#1a1a1a] text-base appearance-none focus:outline-none focus:ring-2 focus:ring-[#0e7c86] focus:ring-offset-2 transition-shadow cursor-pointer"
              >
                {MOTIVOS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              {/* Flecha decorativa accesible */}
              <span
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4a4f57]"
                aria-hidden="true"
              >
                ▾
              </span>
            </div>
          </div>

          {/* Mensaje */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${uid}-mensaje`}
              className="text-sm font-semibold text-[#1a1a1a]"
            >
              Mensaje <span aria-hidden="true" className="text-[#9b1c1c]">*</span>
              <span className="sr-only">(obligatorio)</span>
            </label>
            <textarea
              id={`${uid}-mensaje`}
              required
              rows={5}
              value={form.mensaje}
              onChange={(e) =>
                dispatch({ type: 'SET_FIELD', field: 'mensaje', value: e.target.value })
              }
              placeholder="Cuéntanos lo que necesitas. Todo lo que compartes aquí es confidencial."
              aria-describedby={`${uid}-mensaje-hint`}
              className="px-3.5 py-3 rounded-[10px] border border-[#767b83] bg-white text-[#1a1a1a] text-base placeholder:text-[#767b83] resize-y min-h-[132px] focus:outline-none focus:ring-2 focus:ring-[#0e7c86] focus:ring-offset-2 transition-shadow leading-relaxed"
            />
            <p
              id={`${uid}-mensaje-hint`}
              className="text-xs text-[#4a4f57]"
            >
              Mínimo 10 caracteres. Escribe todo lo que necesites sin límite.
            </p>
          </div>

          {/* Error de envío */}
          {ui.status === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[10px] border border-[#f5c6c6] bg-[#fdecec] px-4 py-3"
            >
              <AlertCircle
                className="w-5 h-5 text-[#9b1c1c] flex-shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm text-[#9b1c1c] leading-relaxed">
                {ui.message}
              </p>
            </div>
          )}

          {/* Aviso de privacidad */}
          <p className="text-xs text-[#4a4f57] leading-relaxed border-t border-[#d4d7dc] pt-4">
            <strong className="text-[#1a1a1a]">Privacidad:</strong> tu mensaje se envía
            de forma directa y cifrada al buzón pastoral. Únicamente los pastores y
            administradores autorizados tienen acceso a leer estas consultas y te responderán
            con reserva pastoral.
          </p>

          {/* Botón de envío */}
          <button
            type="submit"
            disabled={mensajeVacio || mensajeMuyCorto || ui.status === 'loading'}
            aria-disabled={mensajeVacio || mensajeMuyCorto || ui.status === 'loading'}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full bg-[#ae4a84] hover:bg-[#8f3b6b] text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm focus:outline-none focus:ring-2 focus:ring-[#ae4a84] focus:ring-offset-2"
          >
            {ui.status === 'loading' ? (
              <>
                <Loader className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Enviando mensaje…</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Enviar mensaje a los pastores</span>
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
};

export default BuzonPastoralSection;
