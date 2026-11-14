import { AppRole } from '../types/auth';
import { 
  Home,
  Users, 
  GraduationCap, 
  Wallet, 
  ShieldCheck, 
  BookOpen,
  Calendar,
  ShieldAlert,
  Globe,
  MessageSquareHeart,
  LucideIcon 
} from 'lucide-react';

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  allowedRoles: AppRole[];
  icon: LucideIcon;
  description: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'inicio',
    label: 'Inicio',
    path: '/inicio',
    allowedRoles: ['admin', 'tesorero', 'maestro', 'alumno'],
    icon: Home,
    description: 'Resumen personal de avisos, próximos eventos, turnos y pendientes de tu rol',
  },
  {
    id: 'calendario',
    label: 'Calendario',
    path: '/calendario',
    allowedRoles: ['admin', 'tesorero', 'maestro', 'alumno'],
    icon: Calendar,
    description: 'Agenda de cultos, oración, eventos y actividades congregacionales',
  },
  {
    id: 'personas',
    label: 'Personas',
    path: '/personas',
    allowedRoles: ['admin'],
    icon: Users,
    description: 'Directorio de miembros, visitas y contactos congregacionales',
  },
  {
    id: 'clases',
    label: 'Clases',
    path: '/clases',
    allowedRoles: ['admin'],
    icon: GraduationCap,
    description: 'Gestión global de cursos, ciclos y asignación académica',
  },
  {
    id: 'finanzas',
    label: 'Finanzas',
    path: '/finanzas',
    allowedRoles: ['admin', 'tesorero'],
    icon: Wallet,
    description: 'Control de ingresos, ofrendas y egresos con comprobantes',
  },
  {
    id: 'usuarios',
    label: 'Usuarios',
    path: '/usuarios',
    allowedRoles: ['admin'],
    icon: ShieldCheck,
    description: 'Administración de accesos y asignación de roles del sistema',
  },
  {
    id: 'auditoria',
    label: 'Auditoría',
    path: '/auditoria',
    allowedRoles: ['admin'],
    icon: ShieldAlert,
    description: 'Registro cronológico y control de acciones críticas del sistema',
  },
  {
    id: 'buzon-pastoral',
    label: 'Buzón Pastoral',
    path: '/buzon-pastoral',
    allowedRoles: ['admin'],
    icon: MessageSquareHeart,
    description: 'Buzón confidencial de consejería, oración y mensajes a los pastores',
  },
  {
    id: 'mis-clases',
    label: 'Mis clases',
    path: '/mis-clases',
    allowedRoles: ['maestro', 'alumno'],
    icon: BookOpen,
    description: 'Portal de aprendizaje, sesiones, asistencias y entregas',
  },
  {
    id: 'pagina-publica',
    label: 'Página Pública',
    path: '/pagina-publica',
    allowedRoles: ['admin'],
    icon: Globe,
    description: 'Contenido de la página pública: portada, horarios, contacto y Vida en Oasis',
  },
];

/**
 * Prioridad de módulos para la barra inferior móvil cuando hay más de 4 opciones.
 * Los 4 módulos principales con mayor frecuencia de uso congregacional se mantienen
 * fijos en la barra inferior y los demás se agrupan dentro del menú "Más".
 */
export const MOBILE_NAV_PRIORITY: string[] = [
  'inicio',
  'calendario',
  'mis-clases',
  'clases',
  'finanzas',
  'personas',
  'usuarios',
  'buzon-pastoral',
  'auditoria',
  'pagina-publica',
];

export interface MobileNavGroups {
  barItems: NavItemConfig[];
  moreItems: NavItemConfig[];
  hasMore: boolean;
}

/**
 * Obtiene los elementos de navegación para móvil:
 * - Si hay 4 o menos módulos visibles: se devuelven todos en barItems (sin botón "Más").
 * - Si hay más de 4 módulos visibles: se devuelven los primeros 4 ordenados por prioridad
 *   en barItems y el resto en moreItems (para el Bottom Sheet "Más").
 */
export function getMobileNavItems(userRoles: AppRole[]): MobileNavGroups {
  const available = getAvailableNavItems(userRoles);
  if (available.length <= 4) {
    return {
      barItems: available,
      moreItems: [],
      hasMore: false,
    };
  }

  const sorted = [...available].sort((a, b) => {
    const indexA = MOBILE_NAV_PRIORITY.indexOf(a.id);
    const indexB = MOBILE_NAV_PRIORITY.indexOf(b.id);
    const posA = indexA === -1 ? 999 : indexA;
    const posB = indexB === -1 ? 999 : indexB;
    return posA - posB;
  });

  return {
    barItems: sorted.slice(0, 4),
    moreItems: sorted.slice(4),
    hasMore: true,
  };
}

/**
 * Filtra los elementos de navegación accesibles según los roles del usuario.
 * Un usuario puede poseer múltiples roles y recibirá la unión de módulos permitidos.
 */
export function getAvailableNavItems(userRoles: AppRole[]): NavItemConfig[] {
  if (!userRoles || userRoles.length === 0) return [];
  return NAV_ITEMS.filter((item) =>
    item.allowedRoles.some((role) => userRoles.includes(role))
  );
}

/**
 * Comprueba si un usuario con determinados roles tiene permiso para una ruta específica.
 */
export function canAccessPath(path: string, userRoles: AppRole[]): boolean {
  if (!userRoles || userRoles.length === 0) return false;
  const match = NAV_ITEMS.find((item) => item.path === path);
  if (!match) return false;
  return match.allowedRoles.some((role) => userRoles.includes(role));
}

/**
 * Obtiene la ruta por defecto a la que redirigir según los roles del usuario.
 */
export function getDefaultPathForRoles(userRoles: AppRole[]): string {
  const available = getAvailableNavItems(userRoles);
  if (available.length > 0) {
    return available[0].path;
  }
  return '/sin-permisos';
}

