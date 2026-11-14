import React, { useId, useReducer, useRef } from 'react';
import { Mail, Send, CheckCircle, AlertCircle, Loader, MessageSquareHeart } from 'lucide-react';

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
// Envío del mensaje vía mailto (sin backend)
// — En el futuro puede sustituirse por una Edge Function o un servicio externo.
// ---------------------------------------------------------------------------
function buildMailtoUrl(form: FormState, contactEmail: string): string {
  const motivoLabel =
    MOTIVOS.find((m) => m.value === form.motivo)?.label ?? form.motivo;

  const nombre = form.nombre.trim() || '(Anónimo)';
  const contacto = form.contacto.trim() || '(No facilitado)';

  const subject = encodeURIComponent(
    `[Buzón Pastoral] ${motivoLabel} — ${nombre}`
  );

  const body = encodeURIComponent(
    [
      `Nombre o seudónimo: ${nombre}`,
      `Contacto: ${contacto}`,
      `Motivo: ${motivoLabel}`,
      '',
      'Mensaje:',
      form.mensaje.trim(),
      '',
      '— Enviado desde la página web de Centro Cristiano Oasis',
    ].join('\n')
  );

  return `mailto:${contactEmail}?subject=${subject}&body=${body}`;
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
interface BuzonPastoralSectionProps {
  /** Dirección de correo de la iglesia (de public_site_settings.contact_email).
   *  Si está vacía se muestra un mensaje de alternativa. */
  contactEmail?: string;
}

export const BuzonPastoralSection: React.FC<BuzonPastoralSectionProps> = ({
  contactEmail = '',
}) => {
  const uid = useId();
  const [form, dispatch] = useReducer(formReducer, INITIAL_FORM);
  const [ui, setUi] = React.useState<UIState>({ status: 'idle' });
  const successRef = useRef<HTMLDivElement>(null);

  const hasEmail = Boolean(contactEmail.trim());

  // -------------------------------------------------------------------------
  // Validación mínima
  // -------------------------------------------------------------------------
  const mensajeVacio = form.mensaje.trim().length === 0;
  const mensajeMuyCorto = form.mensaje.trim().length < 10;

  // -------------------------------------------------------------------------
  // Envío
  // -------------------------------------------------------------------------
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (mensajeVacio || mensajeMuyCorto) return; // ya bloqueado por disabled

    if (!hasEmail) {
      setUi({
        status: 'error',
        message:
          'En este momento no hay dirección de correo configurada. Puedes contactar por WhatsApp o acercarte en persona al próximo culto.',
      });
      return;
    }

    setUi({ status: 'loading' });

    // Abrimos el cliente de correo del dispositivo con los datos pre-rellenos.
    // Es la única opción segura sin un backend: no expone datos a terceros y
    // funciona para usuarios sin sesión.
    try {
      const mailtoUrl = buildMailtoUrl(form, contactEmail.trim());
      window.location.href = mailtoUrl;

      // Damos un instante para que el sistema operativo abra el cliente de
      // correo antes de mostrar el estado de éxito.
      setTimeout(() => {
        setUi({ status: 'success' });
        dispatch({ type: 'RESET' });
        // Mover el foco al mensaje de confirmación (accesibilidad)
        setTimeout(() => successRef.current?.focus(), 100);
      }, 800);
    } catch {
      setUi({
        status: 'error',
        message:
          'No se pudo abrir el cliente de correo. Por favor, escríbenos directamente por WhatsApp o visítanos en el próximo culto.',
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
              ¡Mensaje preparado!
            </h3>
            <p className="mt-1.5 text-sm sm:text-base text-[#4a4f57] leading-relaxed max-w-sm mx-auto">
              Se ha abierto tu aplicación de correo con el mensaje pre-relleno.
              Solo necesitas pulsar «Enviar» para que llegue a los pastores.
              Si dejaste tu contacto, podrán responderte pronto. ¡Gracias por
              confiar en nosotros!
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
            <div className="space-y-1.5 text-sm sm:text-base text-[#4a4f57] leading-relaxed">
              <p>
                Si puedes,{' '}
                <strong className="text-[#1a1a1a]">comparte tu nombre y un contacto</strong>{' '}
                para que los pastores puedan responderte y acompañarte
                personalmente. La consejería siempre es más efectiva cuando
                sabemos con quién hablamos.
              </p>
              <p className="text-xs text-[#4a4f57]">
                Si la situación lo requiere, también puedes escribir de forma anónima
                —tu mensaje llegará igualmente y será tratado con confidencialidad.
              </p>
            </div>
          </div>
        </div>

        {/* Formulario */}
        {/* eslint-disable-next-line @typescript-eslint/no-misused-promises */}
        <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-5">
          {/* Fila 1: Nombre y Contacto en 1 col (móvil) / 2 col (sm+) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {/* Nombre */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`${uid}-nombre`}
                className="text-sm font-semibold text-[#1a1a1a]"
              >
                Nombre o seudónimo{' '}
                <span className="font-normal text-[#4a4f57]">(opcional)</span>
              </label>
              <input
                id={`${uid}-nombre`}
                type="text"
                autoComplete="name"
                value={form.nombre}
                onChange={(e) =>
                  dispatch({ type: 'SET_FIELD', field: 'nombre', value: e.target.value })
                }
                placeholder="Tu nombre, apodo o déjalo en blanco"
                className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#767b83] bg-white text-[#1a1a1a] text-base placeholder:text-[#767b83] focus:outline-none focus:ring-2 focus:ring-[#0e7c86] focus:ring-offset-2 transition-shadow"
              />
            </div>

            {/* Contacto */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`${uid}-contacto`}
                className="text-sm font-semibold text-[#1a1a1a]"
              >
                Teléfono / Correo de respuesta{' '}
                <span className="font-normal text-[#4a4f57]">(opcional)</span>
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
                placeholder="Si quieres que te respondamos"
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
            <strong className="text-[#1a1a1a]">Privacidad:</strong> al pulsar
            «Enviar mensaje» se abrirá tu aplicación de correo con el mensaje
            pre-rellado. Los pastores recibirán solo lo que escribas y lo
            tratarán con confidencialidad pastoral.{' '}
            <strong className="text-[#1a1a1a]">
              Compartir tu nombre y contacto les permitirá responderte y
              acompañarte mejor.
            </strong>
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
                <span>Preparando mensaje…</span>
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
