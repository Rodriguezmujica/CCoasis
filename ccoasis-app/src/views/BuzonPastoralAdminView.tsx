import React, { useState, useMemo } from 'react';
import {
  MessageSquareHeart,
  RefreshCw,
  Search,
  Lock,
  Mail,
  Phone,
  Copy,
  Check,
  CheckCircle2,
  RotateCcw,
  Archive,
  Trash2,
  AlertCircle,
  Inbox,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { usePastoralMessages } from '../lib/usePastoralMessages';
import { useNotifications } from '../lib/useNotifications';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import {
  PastoralMessage,
  PastoralMessageStatus,
  PASTORAL_STATUS_BADGES,
} from '../types/pastoral';

type FilterTab = 'pendientes' | 'atendidos' | 'archivados' | 'todos';

function formatDate(isoString: string): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCategoryBadge(category: string) {
  const cat = (category || '').toLowerCase();
  if (cat.includes('consej')) {
    return {
      bg: 'bg-[#f6e6ef]',
      text: 'text-[#7a2f5a]',
      border: 'border-[#ae4a84]',
    };
  }
  if (cat.includes('oraci')) {
    return {
      bg: 'bg-[#d9f7f8]',
      text: 'text-[#0a5961]',
      border: 'border-[#0e7c86]',
    };
  }
  if (cat.includes('espiritual')) {
    return {
      bg: 'bg-[#fdf3d6]',
      text: 'text-[#713f12]',
      border: 'border-[#a8741a]',
    };
  }
  return {
    bg: 'bg-[#ebedef]',
    text: 'text-[#4a4f57]',
    border: 'border-[#767b83]',
  };
}

export const BuzonPastoralAdminView: React.FC = () => {
  const { messages, loading, error, isForbidden, refresh, updateStatus, deleteMessage } =
    usePastoralMessages();
  const { refreshPastoralAlerts } = useNotifications();
  const toast = useToast().toast;
  const { confirm } = useConfirm();

  const [activeTab, setActiveTab] = useState<FilterTab>('pendientes');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Contadores por estado
  const counts = useMemo(() => {
    return {
      pendientes: messages.filter((m) => m.status === 'pendiente').length,
      atendidos: messages.filter((m) => m.status === 'atendido').length,
      archivados: messages.filter((m) => m.status === 'archivado').length,
      todos: messages.length,
    };
  }, [messages]);

  // Filtrado por pestaña y búsqueda
  const filteredMessages = useMemo(() => {
    let result = messages;

    if (activeTab === 'pendientes') {
      result = result.filter((m) => m.status === 'pendiente');
    } else if (activeTab === 'atendidos') {
      result = result.filter((m) => m.status === 'atendido');
    } else if (activeTab === 'archivados') {
      result = result.filter((m) => m.status === 'archivado');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          (m.visitor_name && m.visitor_name.toLowerCase().includes(q)) ||
          (m.visitor_contact && m.visitor_contact.toLowerCase().includes(q)) ||
          (m.message && m.message.toLowerCase().includes(q)) ||
          (m.subject_category && m.subject_category.toLowerCase().includes(q))
      );
    }

    return result;
  }, [messages, activeTab, searchQuery]);

  const handleCopyContact = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Contacto copiado al portapapeles.');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStatusChange = async (
    message: PastoralMessage,
    newStatus: PastoralMessageStatus
  ) => {
    setProcessingId(message.id);
    const res = await updateStatus(message.id, newStatus);
    setProcessingId(null);

    if (res.ok) {
      void refreshPastoralAlerts();
      const statusName =
        newStatus === 'atendido'
          ? 'atendido'
          : newStatus === 'archivado'
          ? 'archivado'
          : 'marcado como pendiente';
      toast.success(`Mensaje ${statusName}.`);
    } else {
      toast.error(res.error || 'No se pudo actualizar el estado.');
    }
  };

  const handleDelete = async (message: PastoralMessage) => {
    const ok = await confirm({
      title: 'Eliminar mensaje confidencial',
      message: `¿Estás seguro de que deseas eliminar permanentemente este mensaje de ${
        message.visitor_name || 'un remitente'
      }? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar permanentemente',
      variant: 'danger',
    });

    if (!ok) return;

    setProcessingId(message.id);
    const res = await deleteMessage(message.id);
    setProcessingId(null);

    if (res.ok) {
      void refreshPastoralAlerts();
      toast.success('Mensaje eliminado permanentemente.');
    } else {
      toast.error(res.error || 'No se pudo eliminar el mensaje.');
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Encabezado del Módulo */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className="w-11 h-11 rounded-[12px] bg-[#0e7c86] flex items-center justify-center text-white shadow-sm shrink-0"
            aria-hidden="true"
          >
            <MessageSquareHeart className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[24px] sm:text-[25px] font-extrabold oasis-text-gradient tracking-tight leading-tight">
                Buzón Pastoral y Consejería
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#f6e6ef] text-[#7a2f5a] border border-[#ae4a84]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Privado</span>
              </span>
            </div>
            <p className="text-sm text-[#4a4f57] mt-0.5">
              Solicitudes de consejería, motivos de oración y mensajes directos a los pastores.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#767b83] bg-white hover:bg-[#ebedef] text-[#1a1a1a] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Caso: Acceso denegado por RLS (usuario admin genérico no autorizado en pastoral) */}
      {isForbidden ? (
        <div className="bg-white border-2 border-[#ae4a84] rounded-[16px] p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#f6e6ef] text-[#7a2f5a] inline-flex items-center justify-center">
            <Lock className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-extrabold text-[#1a1a1a]">
              Acceso Confidencial Restringido
            </h2>
            <p className="text-sm text-[#4a4f57] leading-relaxed">
              Esta sección contiene correspondencia pastoral confidencial protegida por reserva.
              Solo los pastores principales y las personas registradas en la lista de delegados
              pastorales tienen permiso para consultar estos mensajes.
            </p>
          </div>
          <div className="bg-[#f5f5f5] border border-[#d4d7dc] rounded-xl p-3 text-xs text-[#4a4f57] max-w-sm">
            Si eres pastor o delegado pastoral, solicita que se añada tu cuenta a la tabla{' '}
            <code className="font-mono text-[#1a1a1a]">pastoral_delegates</code> en Supabase.
          </div>
        </div>
      ) : error ? (
        /* Caso: Error general de carga */
        <div
          role="alert"
          className="bg-white border border-[#f5c6c6] rounded-[16px] p-5 shadow-sm flex items-start gap-3.5"
        >
          <AlertCircle className="w-5 h-5 text-[#9b1c1c] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#9b1c1c]">No se pudieron cargar los mensajes</h2>
            <p className="text-xs text-[#4a4f57]">{error}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-2 text-xs font-bold text-[#0e7c86] hover:underline"
            >
              Intentar de nuevo
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Barra de Filtros y Búsqueda */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            {/* Pestañas de estado */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#ebedef] rounded-xl" role="tablist">
              {(
                [
                  { id: 'pendientes', label: 'Pendientes', count: counts.pendientes },
                  { id: 'atendidos', label: 'Atendidos', count: counts.atendidos },
                  { id: 'archivados', label: 'Archivados', count: counts.archivados },
                  { id: 'todos', label: 'Todos', count: counts.todos },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-[10px] text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 ${
                      isActive
                        ? 'bg-white text-[#1a1a1a] shadow-sm'
                        : 'text-[#4a4f57] hover:text-[#1a1a1a] hover:bg-white/50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-xs ${
                        isActive
                          ? 'bg-[#d9f7f8] text-[#0a5961]'
                          : 'bg-white/80 text-[#4a4f57]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Buscador */}
            <div className="relative min-w-[240px] sm:w-64">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#767b83] pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, texto…"
                className="w-full min-h-[44px] pl-9 pr-3.5 py-2 rounded-xl border border-[#767b83] bg-white text-sm text-[#1a1a1a] placeholder:text-[#767b83] focus:outline-none focus:ring-2 focus:ring-[#0e7c86] focus:ring-offset-2 transition-shadow"
              />
            </div>
          </div>

          {/* Listado de mensajes */}
          {loading ? (
            /* Skeleton loading */
            <div className="space-y-3 animate-pulse" aria-label="Cargando mensajes pastorales">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-[#d4d7dc] rounded-[16px] p-5 space-y-3"
                >
                  <div className="flex justify-between items-center">
                    <div className="h-5 w-28 bg-[#ebedef] rounded-full" />
                    <div className="h-4 w-32 bg-[#ebedef] rounded" />
                  </div>
                  <div className="h-4 w-48 bg-[#ebedef] rounded" />
                  <div className="h-12 w-full bg-[#ebedef] rounded-xl" />
                </div>
              ))}
            </div>
          ) : filteredMessages.length === 0 ? (
            /* Estado vacío compacto */
            <div className="bg-white border border-[#d4d7dc] rounded-[16px] p-8 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#d9f7f8] text-[#0a5961] inline-flex items-center justify-center">
                <Inbox className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#1a1a1a]">
                No hay mensajes en esta bandeja
              </h3>
              <p className="text-xs sm:text-sm text-[#4a4f57] max-w-sm">
                {searchQuery
                  ? 'No se encontraron coincidencias con tu búsqueda. Prueba con otros términos.'
                  : activeTab === 'pendientes'
                  ? '¡Excelente! No tienes consultas pastorales pendientes por atender.'
                  : `No hay mensajes catalogados como «${activeTab}».`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMessages.map((msg) => {
                const isExpanded = expandedId === msg.id;
                const statusBadge = PASTORAL_STATUS_BADGES[msg.status];
                const catBadge = getCategoryBadge(msg.subject_category);
                const isProcessing = processingId === msg.id;

                const hasEmail =
                  msg.visitor_contact && msg.visitor_contact.includes('@');
                const hasPhone =
                  msg.visitor_contact &&
                  /\d{6,}/.test(msg.visitor_contact.replace(/\s+/g, ''));

                return (
                  <article
                    key={msg.id}
                    className={`bg-white border rounded-[16px] p-5 sm:p-6 shadow-sm transition-all ${
                      msg.status === 'pendiente'
                        ? 'border-[#0e7c86]/40 hover:border-[#0e7c86]'
                        : 'border-[#d4d7dc] hover:border-[#767b83]'
                    }`}
                  >
                    {/* Fila 1: Categoría, Estado y Fecha */}
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${catBadge.bg} ${catBadge.text} ${catBadge.border}`}
                        >
                          {msg.subject_category || 'Consulta'}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>
                      <time
                        dateTime={msg.created_at}
                        className="text-xs text-[#4a4f57] font-medium"
                      >
                        {formatDate(msg.created_at)}
                      </time>
                    </div>

                    {/* Fila 2: Remitente y Contacto */}
                    <div className="bg-[#f5f5f5] rounded-xl p-3 sm:p-3.5 mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <div className="text-xs text-[#4a4f57] font-semibold">Remitente:</div>
                        <div className="text-sm font-extrabold text-[#1a1a1a]">
                          {msg.visitor_name?.trim() || '(Sin nombre especificado)'}
                        </div>
                      </div>

                      {msg.visitor_contact?.trim() ? (
                        <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                          <span className="text-xs font-semibold text-[#1a1a1a] bg-white px-2.5 py-1 rounded-[8px] border border-[#d4d7dc]">
                            {msg.visitor_contact}
                          </span>

                          {/* Enlace directo según sea email o teléfono */}
                          {hasEmail && (
                            <a
                              href={`mailto:${msg.visitor_contact.trim()}`}
                              className="min-h-[36px] px-2.5 py-1 rounded-[8px] bg-white hover:bg-[#ebedef] border border-[#767b83] text-xs font-bold text-[#0e7c86] inline-flex items-center gap-1.5 transition-colors"
                              title="Escribir correo"
                            >
                              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Escribir</span>
                            </a>
                          )}

                          {hasPhone && (
                            <a
                              href={`https://wa.me/${msg.visitor_contact.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-2.5 py-1 rounded-[8px] bg-white hover:bg-[#d9f7f8] border border-[#0e7c86] text-xs font-bold text-[#0a5961] inline-flex items-center gap-1.5 transition-colors"
                              title="Abrir WhatsApp"
                            >
                              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>WhatsApp</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopyContact(msg.id, msg.visitor_contact!)}
                            className="min-h-[36px] px-2.5 py-1 rounded-[8px] bg-white hover:bg-[#ebedef] border border-[#767b83] text-xs font-bold text-[#1a1a1a] inline-flex items-center gap-1.5 transition-colors"
                            title="Copiar contacto"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#14532d]" aria-hidden="true" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#767b83] italic">
                          (No facilitó teléfono ni correo de respuesta)
                        </span>
                      )}
                    </div>

                    {/* Fila 3: Contenido del Mensaje */}
                    <div className="space-y-2 mb-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#4a4f57]">
                        Mensaje:
                      </div>
                      <p
                        className={`text-sm sm:text-base text-[#1a1a1a] leading-relaxed whitespace-pre-line ${
                          !isExpanded && msg.message.length > 280 ? 'line-clamp-3' : ''
                        }`}
                      >
                        {msg.message}
                      </p>

                      {msg.message.length > 280 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(msg.id)}
                          className="min-h-[44px] text-xs font-bold text-[#0e7c86] hover:text-[#0a5961] inline-flex items-center gap-1 pt-1"
                        >
                          {isExpanded ? (
                            <>
                              <span>Ver menos</span>
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              <span>Leer mensaje completo</span>
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Fila 4: Barra de Acciones */}
                    <div className="pt-3.5 border-t border-[#d4d7dc] flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {msg.status !== 'atendido' ? (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleStatusChange(msg, 'atendido')}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0e7c86] hover:bg-[#0a5961] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-sm disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>Marcar como Atendido</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleStatusChange(msg, 'pendiente')}
                            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#767b83] bg-white hover:bg-[#ebedef] text-[#1a1a1a] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-4 h-4" aria-hidden="true" />
                            <span>Volver a Pendiente</span>
                          </button>
                        )}

                        {msg.status !== 'archivado' ? (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleStatusChange(msg, 'archivado')}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#767b83] bg-white hover:bg-[#ebedef] text-[#4a4f57] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            <Archive className="w-4 h-4" aria-hidden="true" />
                            <span>Archivar</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleStatusChange(msg, 'pendiente')}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#767b83] bg-white hover:bg-[#ebedef] text-[#4a4f57] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-4 h-4" aria-hidden="true" />
                            <span>Desarchivar</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => void handleDelete(msg)}
                        className="min-h-[44px] px-3 py-2 rounded-xl text-[#9b1c1c] hover:bg-[#fdecec] text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 ml-auto"
                        title="Eliminar mensaje permanentemente"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default BuzonPastoralAdminView;
