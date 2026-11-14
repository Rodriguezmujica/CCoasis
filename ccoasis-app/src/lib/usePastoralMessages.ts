import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { PastoralMessage, PastoralMessageStatus } from '../types/pastoral';

export function usePastoralMessages() {
  const [messages, setMessages] = useState<PastoralMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);

  const fetchMessages = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setError('Supabase no está configurado.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setIsForbidden(false);

    try {
      const { data, error: queryError, status } = await supabase
        .from('pastoral_messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (queryError) {
        if (status === 403 || queryError.code === '42501' || queryError.message?.includes('policy')) {
          setIsForbidden(true);
          setError('No tienes permisos pastorales para consultar estos mensajes.');
        } else {
          setError(queryError.message || 'Error al cargar mensajes pastorales.');
        }
        setMessages([]);
      } else {
        setMessages((data as PastoralMessage[]) || []);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error inesperado';
      setError(msg);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMessages();
  }, [fetchMessages]);

  const updateStatus = async (
    id: string,
    newStatus: PastoralMessageStatus
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { error: updateError } = await supabase
        .from('pastoral_messages')
        .update({ status: newStatus })
        .eq('id', id);

      if (updateError) {
        return { ok: false, error: updateError.message };
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: newStatus } : m))
      );
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar estado.';
      return { ok: false, error: msg };
    }
  };

  const deleteMessage = async (id: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { error: deleteError } = await supabase
        .from('pastoral_messages')
        .delete()
        .eq('id', id);

      if (deleteError) {
        return { ok: false, error: deleteError.message };
      }

      setMessages((prev) => prev.filter((m) => m.id !== id));
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar mensaje.';
      return { ok: false, error: msg };
    }
  };

  return {
    messages,
    loading,
    error,
    isForbidden,
    refresh: fetchMessages,
    updateStatus,
    deleteMessage,
  };
}
