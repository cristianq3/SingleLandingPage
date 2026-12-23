import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  limit,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseDb, getFirebaseAuth, isAuthorizedAdminEmail } from './firebase-client';
import { SITE, SERVICES, FAQS, PORTFOLIO_CASES, DEFAULT_WA_TEMPLATES, type PortfolioCase } from '../data/site';

export type LeadStage = 'nuevo' | 'contactado' | 'diagnostico' | 'propuesta' | 'ganado' | 'perdido';
export type LeadVertical =
  | 'medios-streamers'
  | 'web-autor'
  | 'ia-automatizacion'
  | 'crm-sistemas'
  | 'ecommerce-eventos'
  | 'otro';
export type LeadPriority = 'alta' | 'media' | 'baja';

export interface LeadNote {
  id: string;
  text: string;
  createdAt: string;
  author?: string;
}

export interface Lead {
  id: string;
  ticketCode?: string;
  nombre: string;
  empresa: string;
  whatsapp: string;
  email: string;
  vertical: LeadVertical;
  servicios: string[];
  presupuesto: string;
  moneda: 'ARS' | 'USD';
  valorEstimado: number;
  prioridad: LeadPriority;
  etapa: LeadStage;
  origen: string;
  mensaje: string;
  notas: LeadNote[];
  nextFollowUp?: string;
  lastContactAt?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
  cloudSynced?: boolean;
}

export interface ServiceOverride {
  hidden?: boolean;
  featured?: boolean;
  title?: string;
  needTag?: string;
  impactMetric?: string;
  description?: string;
}

export interface SiteCMSConfig {
  announcement: {
    enabled: boolean;
    tag: string;
    text: string;
    ctaLabel: string;
    ctaHref: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleHighlight: string;
    titleLine2: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
  };
  contact: {
    whatsapp: string;
    whatsappDisplay: string;
    email: string;
    location: string;
    instagram: string;
    youtube: string;
    linkedin: string;
    tiktok: string;
  };
  seo: {
    title: string;
    description: string;
  };
  servicesOverrides: Record<string, ServiceOverride>;
  portfolioCases: PortfolioCase[];
  customFaqs: Array<{ q: string; a: string }>;
  updatedAt: string;
}

export interface WATemplate {
  id: string;
  name: string;
  stage: string;
  body: string;
}

export interface CRMSettings {
  webhookUrl: string;
  webhookEnabled: boolean;
  templates: WATemplate[];
}

export interface AnalyticsSummary {
  totalEvents: number;
  byType: Record<string, number>;
  recent: Array<{ id: string; type: string; label?: string; createdAt: string }>;
}

const LEADS_KEY = 'soluweb_crm_leads_v1';
const CMS_KEY = 'soluweb_cms_config_v1';
const SETTINGS_KEY = 'soluweb_crm_settings_v1';
const ANALYTICS_KEY = 'soluweb_analytics_events_v1';
const DEMO_DISMISSED_KEY = 'soluweb_demo_dismissed_v1';

export const STAGE_META: Array<{ id: LeadStage; label: string; color: string; pillClass: string }> = [
  { id: 'nuevo', label: 'Nuevo', color: '#0F33FF', pillClass: 'bg-brand/20 text-brand-200 border-brand/40' },
  { id: 'contactado', label: 'Contactado', color: '#38BDF8', pillClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { id: 'diagnostico', label: 'Diagnóstico / Meet', color: '#A855F7', pillClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  { id: 'propuesta', label: 'Propuesta Enviada', color: '#FFF498', pillClass: 'bg-spark/15 text-spark border-spark/35' },
  { id: 'ganado', label: 'Cerrado Ganado', color: '#4ADE80', pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { id: 'perdido', label: 'Pausado / Perdido', color: '#F87171', pillClass: 'bg-red-500/15 text-red-300 border-red-500/30' },
];

export const VERTICAL_LABELS: Record<LeadVertical, string> = {
  'medios-streamers': 'Medios, Radios & Streamers',
  'web-autor': 'Diseño Web de Autor',
  'ia-automatizacion': 'Soluciones IA & Flujos',
  'crm-sistemas': 'Panel CRM / Plataforma',
  'ecommerce-eventos': 'E-Commerce / Eventos',
  otro: 'Otro Proyecto',
};

export function getDefaultCMSConfig(): SiteCMSConfig {
  const servicesOverrides: Record<string, ServiceOverride> = {};
  for (const s of SERVICES) {
    servicesOverrides[s.id] = {
      hidden: false,
      featured: Boolean(s.featured),
      title: s.title,
      needTag: s.needTag,
      impactMetric: s.impactMetric,
      description: s.description,
    };
  }
  return {
    announcement: {
      enabled: false,
      tag: 'NUEVO EN SOLUWEB',
      text: 'Clipeadores IA 9:16 + Noticias Automáticas para Medios, Streamers y Radios',
      ctaLabel: 'Ver cómo funciona',
      ctaHref: '/#demo',
    },
    hero: {
      badge: 'Webs · IA · Automatización · LATAM',
      titleLine1: 'Más ventas,',
      titleHighlight: 'menos trabajo',
      titleLine2: 'manual.',
      subtitle:
        'Creamos tu web, ponemos IA a responder tu WhatsApp y ordenamos tus ventas en un CRM. Todo a medida.',
      primaryCta: 'Pedí tu diagnóstico gratis',
      secondaryCta: 'Ver cómo funciona',
    },
    contact: {
      whatsapp: SITE.whatsapp,
      whatsappDisplay: SITE.whatsappDisplay,
      email: SITE.email,
      location: SITE.location,
      instagram: SITE.social.instagram,
      youtube: SITE.social.youtube,
      linkedin: SITE.social.linkedin,
      tiktok: SITE.social.tiktok,
    },
    seo: {
      title: SITE.title,
      description: SITE.description,
    },
    servicesOverrides,
    portfolioCases: PORTFOLIO_CASES.map((c) => ({ ...c })),
    customFaqs: FAQS.map((f) => ({ ...f })),
    updatedAt: new Date().toISOString(),
  };
}

export function getDefaultCRMSettings(): CRMSettings {
  return {
    webhookUrl: '',
    webhookEnabled: false,
    templates: DEFAULT_WA_TEMPLATES.map((t) => ({ ...t })),
  };
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getDemoLeads(): Lead[] {
  const now = Date.now();
  const iso = (offsetHrs: number) => new Date(now - offsetHrs * 3600_000).toISOString();
  const todayStr = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'demo_lead_1',
      ticketCode: 'SW-1042',
      nombre: 'Lucas Pereyra',
      empresa: 'Canal Norte Stream',
      whatsapp: '5493815551101',
      email: 'produccion@canalnortestream.com',
      vertical: 'medios-streamers',
      servicios: ['Clipeadores y Noticias Automáticas con IA', 'Diseño UI, Branding Digital & Motion Graphics'],
      presupuesto: 'USD 1.500 - 3.500',
      moneda: 'USD',
      valorEstimado: 2200,
      prioridad: 'alta',
      etapa: 'diagnostico',
      origen: 'Web · #medios',
      mensaje: 'Emitimos 4 horas diarias de streaming y queremos clipeador automático 9:16 con subtítulos y kit gráfico para YouTube.',
      notas: [
        { id: 'n1', text: 'Lead de ejemplo (podés editarlo o eliminarlo con "Limpiar demos"). Pidió demo en vivo del Clipeador 9:16.', createdAt: iso(18), author: 'Sistema' },
      ],
      nextFollowUp: todayStr,
      createdAt: iso(26),
      updatedAt: iso(18),
      isDemo: true,
      cloudSynced: false,
    },
    {
      id: 'demo_lead_2',
      ticketCode: 'SW-1043',
      nombre: 'Sofía Méndez',
      empresa: 'Estudio Arquitectónico M&A',
      whatsapp: '549115552202',
      email: 'sofia@estudio-ma.com.ar',
      vertical: 'web-autor',
      servicios: ['Diseño y Desarrollo Web Personalizado', 'Paneles CRM y Sistemas Web a Medida'],
      presupuesto: 'USD 1.200 - 2.500',
      moneda: 'USD',
      valorEstimado: 1850,
      prioridad: 'alta',
      etapa: 'nuevo',
      origen: 'Web · Hero',
      mensaje: 'No queremos una web plantilla igual a todos los estudios. Buscamos diseño editorial a medida con panel propio para manejar obras y leads.',
      notas: [],
      nextFollowUp: todayStr,
      createdAt: iso(4),
      updatedAt: iso(4),
      isDemo: true,
      cloudSynced: false,
    },
    {
      id: 'demo_lead_3',
      ticketCode: 'SW-1044',
      nombre: 'Redacción Portal Regional',
      empresa: 'El Mirador Digital',
      whatsapp: '5493855553303',
      email: 'direccion@elmiradordigital.com',
      vertical: 'medios-streamers',
      servicios: ['Clipeadores y Noticias Automáticas con IA', 'Automatización de Procesos e Integraciones'],
      presupuesto: '$1.800.000 ARS',
      moneda: 'ARS',
      valorEstimado: 1800000,
      prioridad: 'media',
      etapa: 'propuesta',
      origen: 'Web · Laboratorio Noticias',
      mensaje: 'Necesitamos automatizar notas locales a partir de audios de radio y generar placas de noticias para Instagram automáticamente.',
      notas: [
        { id: 'n2', text: 'Propuesta enviada con flujo n8n + generador de placas con branding propio.', createdAt: iso(36), author: 'Cristian' },
      ],
      nextFollowUp: todayStr,
      createdAt: iso(72),
      updatedAt: iso(36),
      isDemo: true,
      cloudSynced: false,
    },
  ];
}

export function getLocalLeads(): Lead[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(LEADS_KEY);
  if (raw === null) {
    if (localStorage.getItem(DEMO_DISMISSED_KEY)) return [];
    const demos = getDemoLeads();
    localStorage.setItem(LEADS_KEY, JSON.stringify(demos));
    return demos;
  }
  return safeParse<Lead[]>(raw, []);
}

export function setLocalLeads(leads: Lead[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
}

export function clearDemoLeads(): Lead[] {
  if (typeof window === 'undefined') return [];
  localStorage.setItem(DEMO_DISMISSED_KEY, '1');
  const clean = getLocalLeads().filter((l) => !l.isDemo);
  setLocalLeads(clean);
  return clean;
}

export function getLocalSettings(): CRMSettings {
  if (typeof window === 'undefined') return getDefaultCRMSettings();
  const stored = safeParse<Partial<CRMSettings>>(localStorage.getItem(SETTINGS_KEY), {});
  const def = getDefaultCRMSettings();
  return {
    webhookUrl: stored.webhookUrl ?? def.webhookUrl,
    webhookEnabled: stored.webhookEnabled ?? def.webhookEnabled,
    templates: Array.isArray(stored.templates) && stored.templates.length ? stored.templates : def.templates,
  };
}

export function saveLocalSettings(settings: CRMSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadCRMSettings(): Promise<CRMSettings> {
  const local = getLocalSettings();
  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser && isAuthorizedAdminEmail(auth.currentUser.email)) {
      const snap = await getDoc(doc(getFirebaseDb(), 'crm_settings', 'global'));
      if (snap.exists()) {
        const merged = { ...local, ...(snap.data() as Partial<CRMSettings>) };
        saveLocalSettings(merged);
        return merged;
      }
    }
  } catch {
    // Fallback gracefully to local settings
  }
  return local;
}

export async function saveCRMSettings(settings: CRMSettings): Promise<{ cloudSaved: boolean }> {
  saveLocalSettings(settings);
  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser && isAuthorizedAdminEmail(auth.currentUser.email)) {
      await setDoc(doc(getFirebaseDb(), 'crm_settings', 'global'), settings, { merge: true });
      return { cloudSaved: true };
    }
  } catch {
    // Ignore if offline or permissions not ready
  }
  return { cloudSaved: false };
}

function estimateValue(presupuesto: string): { moneda: 'ARS' | 'USD'; valorEstimado: number } {
  const upper = (presupuesto || '').toUpperCase();
  const nums = presupuesto.replace(/\./g, '').match(/\d+/g)?.map(Number) || [];
  const val = nums.length ? nums[0] : 0;
  if (upper.includes('USD') || (val > 0 && val < 25000)) {
    return { moneda: 'USD', valorEstimado: val || 1500 };
  }
  return { moneda: 'ARS', valorEstimado: val || 1200000 };
}

export async function triggerWebhook(webhookUrl: string, payload: Record<string, unknown>): Promise<boolean> {
  if (!webhookUrl) return false;
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function trackPublicEvent(type: string, label = ''): Promise<void> {
  const now = new Date().toISOString();
  const evt = { id: uid('evt'), type: type.slice(0, 58), label: label.slice(0, 100), createdAt: now };
  if (typeof window !== 'undefined') {
    const list = safeParse<Array<{ id: string; type: string; label?: string; createdAt: string }>>(
      localStorage.getItem(ANALYTICS_KEY),
      []
    );
    list.unshift(evt);
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(list.slice(0, 200)));
  }
  try {
    await addDoc(collection(getFirebaseDb(), 'analytics_events'), {
      type: evt.type,
      label: evt.label,
      createdAt: now,
    });
  } catch {
    // Non-blocking telemetry
  }
}

export async function loadAnalyticsSummary(): Promise<AnalyticsSummary> {
  const localEvents =
    typeof window !== 'undefined'
      ? safeParse<Array<{ id: string; type: string; label?: string; createdAt: string }>>(
          localStorage.getItem(ANALYTICS_KEY),
          []
        )
      : [];

  let merged = [...localEvents];
  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser && isAuthorizedAdminEmail(auth.currentUser.email)) {
      const q = query(collection(getFirebaseDb(), 'analytics_events'), orderBy('createdAt', 'desc'), limit(150));
      const snap = await getDocs(q);
      const cloudEvents = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as { type: string; label?: string; createdAt: string }),
      }));
      if (cloudEvents.length) merged = cloudEvents;
    }
  } catch {
    // Fallback to local
  }

  const byType: Record<string, number> = {};
  for (const e of merged) {
    byType[e.type] = (byType[e.type] || 0) + 1;
  }
  return {
    totalEvents: merged.length,
    byType,
    recent: merged.slice(0, 12),
  };
}

export interface SubmitLeadInput {
  nombre: string;
  empresa?: string;
  whatsapp: string;
  email?: string;
  vertical: LeadVertical;
  servicios: string[];
  presupuesto?: string;
  mensaje?: string;
  origen?: string;
}

export async function submitPublicLead(input: SubmitLeadInput): Promise<Lead> {
  const now = new Date().toISOString();
  const ticketNum = Math.floor(1000 + Math.random() * 9000);
  const { moneda, valorEstimado } = estimateValue(input.presupuesto || '');
  const baseLead: Lead = {
    id: uid('lead'),
    ticketCode: `SW-${ticketNum}`,
    nombre: input.nombre.trim(),
    empresa: (input.empresa || '').trim() || 'Proyecto independiente',
    whatsapp: input.whatsapp.trim(),
    email: (input.email || '').trim(),
    vertical: input.vertical || 'otro',
    servicios: input.servicios.length ? input.servicios : ['Consulta general'],
    presupuesto: input.presupuesto || 'A definir',
    moneda,
    valorEstimado,
    prioridad: valorEstimado >= 2000 || input.servicios.length >= 2 ? 'alta' : 'media',
    etapa: 'nuevo',
    origen: input.origen || 'Web · Formulario',
    mensaje: (input.mensaje || '').trim(),
    notas: [],
    nextFollowUp: new Date().toISOString().slice(0, 10),
    createdAt: now,
    updatedAt: now,
    cloudSynced: false,
  };

  // 1. Persist immediately in localStorage
  const current = getLocalLeads();
  current.unshift(baseLead);
  setLocalLeads(current);

  // 2. Non-blocking telemetry
  void trackPublicEvent('lead_submit', `${baseLead.vertical} · ${baseLead.servicios[0] || ''}`);

  // 3. Persist to Firestore leads collection (public create rule allows 2..160 char nombre & <=25 keys)
  try {
    const firestorePayload = {
      ticketCode: baseLead.ticketCode,
      nombre: baseLead.nombre,
      empresa: baseLead.empresa,
      whatsapp: baseLead.whatsapp,
      email: baseLead.email,
      vertical: baseLead.vertical,
      servicios: baseLead.servicios,
      presupuesto: baseLead.presupuesto,
      moneda: baseLead.moneda,
      valorEstimado: baseLead.valorEstimado,
      prioridad: baseLead.prioridad,
      etapa: baseLead.etapa,
      origen: baseLead.origen,
      mensaje: baseLead.mensaje,
      notas: [],
      nextFollowUp: baseLead.nextFollowUp,
      createdAt: baseLead.createdAt,
      updatedAt: baseLead.updatedAt,
    };
    const ref = await addDoc(collection(getFirebaseDb(), 'leads'), firestorePayload);
    baseLead.cloudSynced = true;
    // Update local ID to match Firestore ID so future edits correlate cleanly
    const updated = getLocalLeads().map((l) => (l.id === baseLead.id ? { ...l, id: ref.id, cloudSynced: true } : l));
    setLocalLeads(updated);
    baseLead.id = ref.id;
  } catch {
    // Offline or Firestore DB not provisioned yet; stays queued in localStorage for sync
  }

  // 4. Trigger webhook if configured locally
  const settings = getLocalSettings();
  if (settings.webhookEnabled && settings.webhookUrl) {
    void triggerWebhook(settings.webhookUrl, { event: 'lead.created', lead: baseLead });
  }

  return baseLead;
}

export function subscribeLeads(
  onUpdate: (leads: Lead[]) => void,
  onSyncStatus: (status: { mode: 'cloud' | 'local'; pendingSync: number; error?: string }) => void
): Unsubscribe {
  const local = getLocalLeads();
  onUpdate(local);

  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user || !isAuthorizedAdminEmail(user.email)) {
    const pending = local.filter((l) => !l.isDemo && !l.cloudSynced).length;
    onSyncStatus({ mode: 'local', pendingSync: pending });
    return () => {};
  }

  try {
    const q = query(collection(getFirebaseDb(), 'leads'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const cloudLeads: Lead[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<Lead, 'id'>),
          id: d.id,
          cloudSynced: true,
        }));

        // Merge unsynced real local leads that are not yet in Firestore
        const currentLocal = getLocalLeads();
        const unsyncedLocal = currentLocal.filter(
          (loc) => !loc.isDemo && !loc.cloudSynced && !cloudLeads.some((c) => c.ticketCode && c.ticketCode === loc.ticketCode)
        );
        const demoLocal = cloudLeads.length === 0 ? currentLocal.filter((l) => l.isDemo) : [];

        const merged = [...unsyncedLocal, ...cloudLeads, ...demoLocal].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        setLocalLeads(merged);
        onUpdate(merged);
        onSyncStatus({ mode: 'cloud', pendingSync: unsyncedLocal.length });
      },
      (err) => {
        onSyncStatus({
          mode: 'local',
          pendingSync: local.filter((l) => !l.isDemo && !l.cloudSynced).length,
          error: err.message,
        });
      }
    );
  } catch (err) {
    onSyncStatus({
      mode: 'local',
      pendingSync: local.filter((l) => !l.isDemo && !l.cloudSynced).length,
      error: err instanceof Error ? err.message : 'Error conectando Firestore',
    });
    return () => {};
  }
}

export async function saveLead(lead: Lead): Promise<Lead> {
  const now = new Date().toISOString();
  const next: Lead = { ...lead, updatedAt: now };

  const all = getLocalLeads();
  const exists = all.some((l) => l.id === next.id);
  const updatedList = exists ? all.map((l) => (l.id === next.id ? next : l)) : [next, ...all];
  setLocalLeads(updatedList);

  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser && isAuthorizedAdminEmail(auth.currentUser.email) && !next.isDemo) {
      const { id, isDemo, cloudSynced, ...data } = next;
      if (id.startsWith('lead_')) {
        const ref = await addDoc(collection(getFirebaseDb(), 'leads'), data);
        next.id = ref.id;
        next.cloudSynced = true;
      } else {
        await setDoc(doc(getFirebaseDb(), 'leads', id), data, { merge: true });
        next.cloudSynced = true;
      }
      setLocalLeads(getLocalLeads().map((l) => (l.id === id || l.id === next.id ? next : l)));
    }
  } catch {
    // Keep local copy
  }

  return next;
}

export async function updateLeadStage(leadId: string, etapa: LeadStage): Promise<void> {
  const all = getLocalLeads();
  const target = all.find((l) => l.id === leadId);
  if (!target) return;
  const now = new Date().toISOString();
  const updated: Lead = { ...target, etapa, updatedAt: now };
  setLocalLeads(all.map((l) => (l.id === leadId ? updated : l)));

  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser && isAuthorizedAdminEmail(auth.currentUser.email) && !target.isDemo && !leadId.startsWith('lead_')) {
      await updateDoc(doc(getFirebaseDb(), 'leads', leadId), { etapa, updatedAt: now });
    }
  } catch {
    // Keep local update
  }
}

export async function addLeadNote(leadId: string, text: string, author = 'Cristian'): Promise<Lead | null> {
  const all = getLocalLeads();
  const target = all.find((l) => l.id === leadId);
  if (!target || !text.trim()) return null;
  const note: LeadNote = {
    id: uid('note'),
    text: text.trim(),
    createdAt: new Date().toISOString(),
    author,
  };
  const updated: Lead = {
    ...target,
    notas: [note, ...(target.notas || [])],
    updatedAt: new Date().toISOString(),
  };
  return saveLead(updated);
}

export async function deleteLead(leadId: string): Promise<void> {
  const target = getLocalLeads().find((l) => l.id === leadId);
  setLocalLeads(getLocalLeads().filter((l) => l.id !== leadId));
  try {
    const auth = getFirebaseAuth();
    if (
      auth.currentUser &&
      isAuthorizedAdminEmail(auth.currentUser.email) &&
      target &&
      !target.isDemo &&
      !leadId.startsWith('lead_')
    ) {
      await deleteDoc(doc(getFirebaseDb(), 'leads', leadId));
    }
  } catch {
    // Ignore cloud delete error
  }
}

export async function syncLocalLeadsToCloud(): Promise<{ synced: number; failed: number }> {
  const auth = getFirebaseAuth();
  if (!auth.currentUser || !isAuthorizedAdminEmail(auth.currentUser.email)) {
    return { synced: 0, failed: 0 };
  }
  const all = getLocalLeads();
  let synced = 0;
  let failed = 0;
  const nextList: Lead[] = [];

  for (const lead of all) {
    if (lead.isDemo || lead.cloudSynced) {
      nextList.push(lead);
      continue;
    }
    try {
      const { id, isDemo, cloudSynced, ...data } = lead;
      const ref = await addDoc(collection(getFirebaseDb(), 'leads'), data);
      nextList.push({ ...lead, id: ref.id, cloudSynced: true });
      synced++;
    } catch {
      nextList.push(lead);
      failed++;
    }
  }
  setLocalLeads(nextList);
  return { synced, failed };
}

export async function loadPublishedCMSConfig(): Promise<SiteCMSConfig> {
  const defaults = getDefaultCMSConfig();
  const local = typeof window !== 'undefined' ? safeParse<Partial<SiteCMSConfig>>(localStorage.getItem(CMS_KEY), {}) : {};

  let merged: SiteCMSConfig = {
    ...defaults,
    ...local,
    announcement: { ...defaults.announcement, ...(local.announcement || {}) },
    hero: { ...defaults.hero, ...(local.hero || {}) },
    contact: { ...defaults.contact, ...(local.contact || {}) },
    seo: { ...defaults.seo, ...(local.seo || {}) },
    servicesOverrides: { ...defaults.servicesOverrides, ...(local.servicesOverrides || {}) },
    portfolioCases: Array.isArray(local.portfolioCases) && local.portfolioCases.length ? local.portfolioCases : defaults.portfolioCases,
    customFaqs: Array.isArray(local.customFaqs) && local.customFaqs.length ? local.customFaqs : defaults.customFaqs,
  };

  try {
    const snap = await getDoc(doc(getFirebaseDb(), 'site_config', 'published'));
    if (snap.exists()) {
      const remote = snap.data() as Partial<SiteCMSConfig>;
      merged = {
        ...merged,
        ...remote,
        announcement: { ...merged.announcement, ...(remote.announcement || {}) },
        hero: { ...merged.hero, ...(remote.hero || {}) },
        contact: { ...merged.contact, ...(remote.contact || {}) },
        seo: { ...merged.seo, ...(remote.seo || {}) },
        servicesOverrides: { ...merged.servicesOverrides, ...(remote.servicesOverrides || {}) },
        portfolioCases:
          Array.isArray(remote.portfolioCases) && remote.portfolioCases.length ? remote.portfolioCases : merged.portfolioCases,
        customFaqs: Array.isArray(remote.customFaqs) && remote.customFaqs.length ? remote.customFaqs : merged.customFaqs,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(CMS_KEY, JSON.stringify(merged));
      }
    }
  } catch {
    // Use local/defaults gracefully
  }
  return merged;
}

export async function savePublishedCMSConfig(config: SiteCMSConfig): Promise<{ cloudSaved: boolean }> {
  const stamped: SiteCMSConfig = { ...config, updatedAt: new Date().toISOString() };
  if (typeof window !== 'undefined') {
    localStorage.setItem(CMS_KEY, JSON.stringify(stamped));
  }
  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser && isAuthorizedAdminEmail(auth.currentUser.email)) {
      await setDoc(doc(getFirebaseDb(), 'site_config', 'published'), stamped);
      return { cloudSaved: true };
    }
  } catch {
    // Saved locally
  }
  return { cloudSaved: false };
}

export function exportLeadsCSV(leads: Lead[]): string {
  const header = ['Ticket', 'Nombre', 'Empresa', 'WhatsApp', 'Email', 'Vertical', 'Etapa', 'Prioridad', 'Moneda', 'Valor', 'Servicios', 'Origen', 'Fecha'];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = leads.map((l) =>
    [
      l.ticketCode || l.id,
      l.nombre,
      l.empresa,
      l.whatsapp,
      l.email,
      VERTICAL_LABELS[l.vertical] || l.vertical,
      l.etapa,
      l.prioridad,
      l.moneda,
      l.valorEstimado,
      (l.servicios || []).join(' | '),
      l.origen,
      l.createdAt,
    ]
      .map(esc)
      .join(',')
  );
  return [header.map(esc).join(','), ...rows].join('\n');
}

export function exportLeadsJSON(leads: Lead[]): string {
  return JSON.stringify(leads, null, 2);
}

export function importLeadsJSON(rawJson: string): Lead[] {
  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) throw new Error('El archivo JSON debe contener un array de leads.');
  const existing = getLocalLeads();
  const incoming: Lead[] = parsed
    .filter((x) => x && typeof x.nombre === 'string')
    .map((x) => ({
      id: x.id || uid('lead'),
      ticketCode: x.ticketCode || `SW-${Math.floor(1000 + Math.random() * 9000)}`,
      nombre: String(x.nombre),
      empresa: String(x.empresa || ''),
      whatsapp: String(x.whatsapp || ''),
      email: String(x.email || ''),
      vertical: (x.vertical as LeadVertical) || 'otro',
      servicios: Array.isArray(x.servicios) ? x.servicios.map(String) : [],
      presupuesto: String(x.presupuesto || 'A definir'),
      moneda: x.moneda === 'USD' ? 'USD' : 'ARS',
      valorEstimado: Number(x.valorEstimado || 0),
      prioridad: (x.prioridad as LeadPriority) || 'media',
      etapa: (x.etapa as LeadStage) || 'nuevo',
      origen: String(x.origen || 'Importado'),
      mensaje: String(x.mensaje || ''),
      notas: Array.isArray(x.notas) ? x.notas : [],
      createdAt: x.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cloudSynced: false,
    }));
  const merged = [...incoming, ...existing.filter((e) => !incoming.some((i) => i.id === e.id))];
  setLocalLeads(merged);
  return merged;
}
