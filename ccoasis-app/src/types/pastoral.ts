export type PastoralMessageStatus = 'pendiente' | 'atendido' | 'archivado';

export interface PastoralMessage {
  id: string;
  sender_id: string | null;
  visitor_name: string | null;
  visitor_contact: string | null;
  subject_category: string;
  message: string;
  status: PastoralMessageStatus;
  created_at: string;
  updated_at: string;
}

export interface PastoralDelegate {
  id: string;
  user_id: string;
  email: string;
  created_at: string;
}

export const PASTORAL_STATUS_LABELS: Record<PastoralMessageStatus, string> = {
  pendiente: 'Pendiente',
  atendido: 'Atendido',
  archivado: 'Archivado',
};

export const PASTORAL_STATUS_BADGES: Record<
  PastoralMessageStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  pendiente: {
    label: 'Pendiente',
    bg: 'bg-[#fdf3d6]',
    text: 'text-[#713f12]',
    border: 'border-[#a8741a]',
  },
  atendido: {
    label: 'Atendido',
    bg: 'bg-[#e3f5e9]',
    text: 'text-[#14532d]',
    border: 'border-[#2f7d4f]',
  },
  archivado: {
    label: 'Archivado',
    bg: 'bg-[#ebedef]',
    text: 'text-[#5b6068]',
    border: 'border-[#d4d7dc]',
  },
};
