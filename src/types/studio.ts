/** Linhas do banco v2 (`docs/schema.sql`, F2.1). Espelham as colunas das
 *  tabelas — a camada de serviço (`lib/studio-service.ts` e
 *  `lib/scheduling/*`) lê e grava nesses formatos e traduz para os formatos
 *  que as telas usam (`types/catalog.ts`, `AgendaAppointment`…). */

import type { AdOrigin } from '../lib/ad-origin';

/** `trial`: teste grátis de 7 dias (2026-12-23); `paid_until` é o fim dele. */
export type PlanStatus = 'preview' | 'trial' | 'active' | 'suspended' | 'canceled';
export type BookingMode = 'auto' | 'approval';
export type CaktoPlan = 'mensal' | 'anual';
export type LayoutModelValue = 'mosaico' | 'classico';
export type ThemeVariantValue = 'rose' | 'luxury';

export interface InstructionItemRow {
  id: string;
  title: string;
  description: string;
}

export interface StudioRow {
  id: string;
  created_at: string;
  updated_at: string;

  slug: string;
  owner_name: string;
  studio_name: string | null;
  studio_label: string | null;
  hero_phrase: string | null;
  bio: string | null;
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
  maps_url: string | null;

  avatar_url: string | null;
  cover_media_url: string | null;
  instructions_bg_url: string | null;
  final_screen_bg_url: string | null;
  cta_bg_url: string | null;
  layout_model: LayoutModelValue;
  theme_variant: ThemeVariantValue;
  /** Tema do app da profissional (Configurações), separado do catálogo. */
  app_theme?: ThemeVariantValue;
  categories: string[];
  instructions_items: InstructionItemRow[];

  booking_mode: BookingMode;
  whatsapp_button_enabled: boolean;
  agenda_paused: boolean;
  cancellation_notice_hours: number;
  min_notice_minutes: number;
  booking_window_days: number;
  post_booking_message: string | null;
  /** Sinal contra falta (Pro, parte 2 D). Opcionais: antes do SQL não existem. */
  deposit_enabled?: boolean | null;
  deposit_amount?: number | string | null;
  deposit_pix_key?: string | null;
  deposit_deadline_hours?: number | null;
  /** Cartão fidelidade (Pro, parte 2 H). Opcionais: antes do SQL não existem. */
  loyalty_enabled?: boolean | null;
  loyalty_goal?: number | null;
  loyalty_reward?: string | null;
  loyalty_service_ids?: string[] | null;
  loyalty_started_at?: string | null;

  plan_status: PlanStatus;
  cakto_plan: CaktoPlan | null;
  cakto_order_id: string | null;
  cakto_subscription_ref: string | null;
  paid_until: string | null;
  manual_plan: boolean;
  /** Plano Pro (parte 2): vale até esta data (+ folga). Separado de `paid_until`. */
  pro_until: string | null;
  /** Pro liberado à mão pelo admin (nunca vence). */
  manual_pro: boolean;
  pro_subscription_ref: string | null;
  billing_email: string | null;
  preview_code: string | null;
  preview_expires_at: string | null;
  acquisition_source: string | null;
  /** Anúncio de onde ela veio. Opcional: antes do SQL não existe. */
  ad_origin?: AdOrigin | null;

  edit_token: string;
  auth_user_id: string | null;
  app_short_code: string | null;
  disabled: boolean;
  onboarding_steps: Record<string, unknown>;
}

export interface ServiceRow {
  id: string;
  studio_id: string;
  created_at: string;
  updated_at: string;
  position: number;
  title: string;
  description: string | null;
  category: string | null;
  /** `null` = "sob consulta". Vem do PostgREST como número ou string. */
  price: number | string | null;
  price_from: boolean;
  duration_minutes: number;
  image_url: string | null;
  extra_photos: string[];
  badge: string | null;
  is_highlight: boolean;
  specs: [string, string][];
  bookable: boolean;
  active: boolean;
}

export interface ServiceVariationRow {
  id: string;
  service_id: string;
  created_at: string;
  position: number;
  name: string;
  duration_minutes: number;
  price: number | string | null;
}

export interface ClientRow {
  id: string;
  studio_id: string;
  created_at: string;
  updated_at: string;
  name: string;
  whatsapp: string | null;
  whatsapp_digits: string;
  email: string | null;
  birth_date: string | null;
  notes: string | null;
  source: 'booking' | 'manual';
  /** Cartão fidelidade: selos já trocados por prêmio. */
  loyalty_used?: number;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'canceled' | 'completed' | 'no_show';
export type AppointmentOrigin = 'catalog' | 'professional' | 'record';

export interface AppointmentRow {
  id: string;
  studio_id: string;
  client_id: string;
  created_at: string;
  updated_at: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  origin: AppointmentOrigin;
  total_price: number | string | null;
  amount_received: number | string | null;
  client_notes: string | null;
  notes: string | null;
  manage_token: string;
  canceled_at: string | null;
  canceled_by: 'client' | 'professional' | null;
  cancel_reason: string | null;
  /** Sinal contra falta (Pro): valor pedido (null = sem sinal) e quando ela confirmou. */
  deposit_amount?: number | string | null;
  deposit_paid_at?: string | null;
}

export interface AppointmentItemRow {
  id: string;
  appointment_id: string;
  position: number;
  service_id: string | null;
  variation_id: string | null;
  title: string;
  duration_minutes: number;
  price: number | string | null;
}
