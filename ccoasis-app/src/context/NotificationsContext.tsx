import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { UserNotification } from '../types/notifications';
import { useAuth } from './AuthContext';

export interface PastoralPendingAlert {
  id: string;
  visitor_name: string | null;
  subject_category: string;
  created_at: string;
}

export interface NotificationsContextType {
  notifications: UserNotification[];
  unreadCount: number;
  totalUnreadCount: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  markAsRead: (id: string) => Promise<boolean>;
  markAllAsRead: () => Promise<boolean>;
  deleteNotification: (id: string) => Promise<boolean>;
  // Buzón Pastoral
  pendingPastoralCount: number;
  pendingPastoralMessages: PastoralPendingAlert[];
  refreshPastoralAlerts: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, roles } = useAuth();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Estado del Buzón Pastoral
  const [pendingPastoralCount, setPendingPastoralCount] = useState<number>(0);
  const [pendingPastoralMessages, setPendingPastoralMessages] = useState<PastoralPendingAlert[]>([]);

  const mountedRef = useRef<boolean>(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const userId = user?.id;

  // Carga inicial o refetch de notificaciones de usuario
  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchErr } = await supabase
        .from('user_notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (fetchErr) throw fetchErr;

      if (mountedRef.current) {
        setNotifications((data as UserNotification[]) || []);
      }
    } catch (err: any) {
      console.error('Error al cargar notificaciones:', err);
      if (mountedRef.current) {
        setError(err.message || 'No se pudieron cargar las notificaciones.');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  // Consulta ligera de mensajes pastorales pendientes (solo para admin/pastor)
  const fetchPastoralAlerts = useCallback(async () => {
    if (!userId || !roles.includes('admin')) {
      if (mountedRef.current) {
        setPendingPastoralCount(0);
        setPendingPastoralMessages([]);
      }
      return;
    }

    try {
      // Las políticas RLS en 021 y 022 restringen esto a is_pastoral_authorized().
      // Si el usuario no es pastor ni delegado, PostgREST retorna count = 0 automáticamente sin error.
      const { data, count, error: qErr } = await supabase
        .from('pastoral_messages')
        .select('id, visitor_name, subject_category, created_at', { count: 'exact' })
        .eq('status', 'pendiente')
        .order('created_at', { ascending: false })
        .limit(5);

      if (qErr) {
        if (mountedRef.current) {
          setPendingPastoralCount(0);
          setPendingPastoralMessages([]);
        }
        return;
      }

      if (mountedRef.current) {
        setPendingPastoralCount(count ?? (data ? data.length : 0));
        setPendingPastoralMessages((data as PastoralPendingAlert[]) || []);
      }
    } catch {
      if (mountedRef.current) {
        setPendingPastoralCount(0);
        setPendingPastoralMessages([]);
      }
    }
  }, [userId, roles]);

  // Efecto para cargar y suscribirse a cambios en tiempo real
  useEffect(() => {
    fetchNotifications();
    fetchPastoralAlerts();

    if (!userId) return;

    // 1. Canal Realtime para user_notifications
    const channelName = `user-notifs-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    // 2. Canal Realtime para pastoral_messages (solo suscrito si el usuario es admin)
    let pastoralChannel: ReturnType<typeof supabase.channel> | null = null;
    if (roles.includes('admin')) {
      const pastoralChannelName = `pastoral-notifs-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      pastoralChannel = supabase
        .channel(pastoralChannelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'pastoral_messages',
          },
          () => {
            fetchPastoralAlerts();
          }
        )
        .subscribe();
    }

    return () => {
      supabase.removeChannel(channel);
      if (pastoralChannel) {
        supabase.removeChannel(pastoralChannel);
      }
    };
  }, [userId, roles, fetchNotifications, fetchPastoralAlerts]);

  // Conteo reactivo de no leídas en user_notifications
  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read_at).length;
  }, [notifications]);

  // Conteo total para la campana (notificaciones regulares + mensajes pastorales pendientes)
  const totalUnreadCount = useMemo(() => {
    return unreadCount + pendingPastoralCount;
  }, [unreadCount, pendingPastoralCount]);

  // Marcar una notificación individual como leída
  const markAsRead = async (id: string): Promise<boolean> => {
    if (!userId) return false;

    // Actualización optimista local
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_at: n.read_at || new Date().toISOString() } : n))
    );

    try {
      const { error: updateErr } = await supabase
        .from('user_notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', userId);

      if (updateErr) throw updateErr;
      return true;
    } catch (err: any) {
      console.error('Error al marcar notificación como leída:', err);
      fetchNotifications();
      return false;
    }
  };

  // Marcar todas las notificaciones no leídas como leídas
  const markAllAsRead = async (): Promise<boolean> => {
    if (!userId) return false;

    const unreadIds = notifications.filter((n) => !n.read_at).map((n) => n.id);
    if (unreadIds.length === 0) return true;

    setActionLoading(true);
    const nowIso = new Date().toISOString();

    // Actualización optimista local
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || nowIso })));

    try {
      const { error: updateErr } = await supabase
        .from('user_notifications')
        .update({ read_at: nowIso })
        .eq('user_id', userId)
        .is('read_at', null);

      if (updateErr) throw updateErr;
      return true;
    } catch (err: any) {
      console.error('Error al marcar todas como leídas:', err);
      fetchNotifications();
      return false;
    } finally {
      if (mountedRef.current) {
        setActionLoading(false);
      }
    }
  };

  // Eliminar una notificación
  const deleteNotification = async (id: string): Promise<boolean> => {
    if (!userId) return false;

    // Actualización optimista local
    setNotifications((prev) => prev.filter((n) => n.id !== id));

    try {
      const { error: deleteErr } = await supabase
        .from('user_notifications')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (deleteErr) throw deleteErr;
      return true;
    } catch (err: any) {
      console.error('Error al eliminar notificación:', err);
      fetchNotifications();
      return false;
    }
  };

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        totalUnreadCount,
        loading,
        actionLoading,
        error,
        refetch: fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        pendingPastoralCount,
        pendingPastoralMessages,
        refreshPastoralAlerts: fetchPastoralAlerts,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications debe utilizarse dentro de un NotificationsProvider.');
  }
  return context;
};
