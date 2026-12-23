import {
  getFirebaseAuth,
  googleProvider,
  isAuthorizedAdminEmail,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from '../lib/firebase-client';
import {
  STAGE_META,
  VERTICAL_LABELS,
  getDefaultCMSConfig,
  getDefaultCRMSettings,
  getLocalLeads,
  clearDemoLeads,
  subscribeLeads,
  saveLead,
  updateLeadStage,
  addLeadNote,
  deleteLead,
  syncLocalLeadsToCloud,
  loadPublishedCMSConfig,
  savePublishedCMSConfig,
  loadCRMSettings,
  saveCRMSettings,
  loadAnalyticsSummary,
  triggerWebhook,
  exportLeadsCSV,
  exportLeadsJSON,
  importLeadsJSON,
  uid,
  type Lead,
  type LeadStage,
  type LeadVertical,
  type LeadPriority,
  type SiteCMSConfig,
  type CRMSettings,
} from '../lib/crm-store';
import { SERVICES } from '../data/site';

let leads: Lead[] = [];
let cmsConfig: SiteCMSConfig = getDefaultCMSConfig();
let crmSettings: CRMSettings = getDefaultCRMSettings();
let unsubscribeLeads: (() => void) | null = null;
let crmViewMode: 'kanban' | 'table' = 'kanban';
let activeLeadId: string | null = null;
let draggedLeadId: string | null = null;

// DOM helpers
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;
const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function showToast(msg: string, isError = false) {
  const el = $('panel-toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `fixed right-5 bottom-5 z-50 rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl ${
    isError ? 'border-red-400/50 bg-[#1B0D10] text-red-200' : 'border-emerald-400/40 bg-[#0D1A18] text-emerald-300'
  }`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3600);
}

function showAuthAlert(msg: string, showConsoleLink = false) {
  const box = $('auth-alert');
  const txt = $('auth-alert-text');
  const lnk = $('auth-console-link');
  if (!box || !txt || !lnk) return;
  txt.textContent = msg;
  box.classList.remove('hidden');
  lnk.classList.toggle('hidden', !showConsoleLink);
}

function formatMoney(val: number, cur: 'ARS' | 'USD') {
  const formatted = Math.round(val || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return cur === 'USD' ? `USD ${formatted}` : `$${formatted}`;
}

function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================================
// AUTHENTICATION FLOW
// ============================================================================
async function enterPanel(mode: 'cloud' | 'local', emailLabel?: string) {
  $('panel-auth-view')?.classList.add('hidden');
  $('panel-app-view')?.classList.remove('hidden');
  $('panel-app-view')?.classList.add('flex');

  crmSettings = await loadCRMSettings();
  cmsConfig = await loadPublishedCMSConfig();

  renderCMSForm();
  renderConfigForm();
  startLeadsSubscription();
  void refreshAnalytics();

  if (mode === 'cloud' && emailLabel) {
    showToast(`Conectado como ${emailLabel}`);
  }
}

function exitToAuth() {
  unsubscribeLeads?.();
  unsubscribeLeads = null;
  $('panel-app-view')?.classList.add('hidden');
  $('panel-app-view')?.classList.remove('flex');
  $('panel-auth-view')?.classList.remove('hidden');
}

function initAuth() {
  const auth = getFirebaseAuth();

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (isAuthorizedAdminEmail(user.email)) {
        await enterPanel('cloud', user.email || undefined);
      } else {
        await signOut(auth);
        showAuthAlert(`La cuenta ${user.email} no tiene permisos de administrador en Soluweb.`);
      }
      return;
    }
    exitToAuth();
  });

  $('btn-google-login')?.addEventListener('click', async () => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdminEmail(res.user.email)) {
        await signOut(auth);
        showAuthAlert(`La cuenta ${res.user.email} no está autorizada. Usá cristianq3@gmail.com, soluweb@gmail.com o soluwebargentina@gmail.com.`);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const needsProviderSetup =
        code.includes('operation-not-allowed') ||
        code.includes('configuration-not-found') ||
        code.includes('unauthorized-domain');
      showAuthAlert(
        needsProviderSetup
          ? 'Habilitá el proveedor Google y el dominio soluweb.com.ar en Firebase Authentication Console para ingresar de forma segura.'
          : `No se pudo iniciar sesión con Google (${code || 'error de ventana'}).`,
        needsProviderSetup
      );
    }
  });

  $('email-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($<HTMLInputElement>('login-email')?.value || '').trim();
    const pass = $<HTMLInputElement>('login-pass')?.value || '';
    if (!email || !pass) return showAuthAlert('Completá email y contraseña.');
    try {
      const res = await signInWithEmailAndPassword(auth, email, pass);
      if (!isAuthorizedAdminEmail(res.user.email)) {
        await signOut(auth);
        showAuthAlert(`El email ${res.user.email} no es administrador autorizado.`);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      showAuthAlert(`Error al ingresar con email (${code || 'credenciales inválidas'}).`);
    }
  });

  $('btn-logout')?.addEventListener('click', async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    exitToAuth();
  });
}

// ============================================================================
// LEADS SUBSCRIPTION & REALTIME SYNC
// ============================================================================
function startLeadsSubscription() {
  unsubscribeLeads?.();
  unsubscribeLeads = subscribeLeads(
    (nextLeads) => {
      leads = nextLeads;
      renderResumen();
      renderCRM();
      const hasDemos = leads.some((l) => l.isDemo);
      $('btn-clear-demos')?.classList.toggle('hidden', !hasDemos);
    },
    (status) => {
      const badge = $('sync-status-badge');
      const syncBtn = $('btn-sync-cloud');
      const countEl = $('pending-sync-count');
      if (badge) {
        if (status.mode === 'cloud') {
          badge.className =
            'inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300';
          badge.innerHTML = '<span class="size-2 rounded-full bg-emerald-400"></span> Cloud Firestore Activo';
        } else {
          badge.className =
            'inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-bold text-amber-300';
          badge.innerHTML = '<span class="size-2 rounded-full bg-amber-400"></span> Modo Local (Navegador)';
        }
      }
      if (syncBtn && countEl) {
        countEl.textContent = String(status.pendingSync);
        syncBtn.classList.toggle('hidden', !(status.mode === 'cloud' && status.pendingSync > 0));
      }
    }
  );
}

async function refreshAnalytics() {
  const summary = await loadAnalyticsSummary();
  const el = $('kpi-events');
  if (el) el.textContent = String(summary.totalEvents);
}

// ============================================================================
// NAVIGATION TABS
// ============================================================================
function initTabs() {
  const btns = document.querySelectorAll<HTMLButtonElement>('[data-panel-tab]');
  const views = document.querySelectorAll<HTMLElement>('.panel-view');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-panel-tab');
      btns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('bg-brand', active);
        b.classList.toggle('text-white', active);
        b.classList.toggle('text-ink-300', !active);
      });
      views.forEach((v) => v.classList.toggle('hidden', v.id !== `view-${tab}`));
      if (tab === 'resumen') void refreshAnalytics();
    });
  });
}

// ============================================================================
// VIEW 1: RESUMEN EJECUTIVO
// ============================================================================
function renderResumen() {
  const total = leads.length;
  const nuevos = leads.filter((l) => l.etapa === 'nuevo').length;
  const activeLeads = leads.filter((l) => l.etapa !== 'perdido' && l.etapa !== 'ganado');
  const pipeUSD = activeLeads.filter((l) => l.moneda === 'USD').reduce((acc, l) => acc + (l.valorEstimado || 0), 0);
  const pipeARS = activeLeads.filter((l) => l.moneda === 'ARS').reduce((acc, l) => acc + (l.valorEstimado || 0), 0);
  const wonLeads = leads.filter((l) => l.etapa === 'ganado');
  const wonUSD = wonLeads.filter((l) => l.moneda === 'USD').reduce((acc, l) => acc + (l.valorEstimado || 0), 0);
  const wonARS = wonLeads.filter((l) => l.moneda === 'ARS').reduce((acc, l) => acc + (l.valorEstimado || 0), 0);

  if ($('kpi-total')) $('kpi-total')!.textContent = String(total);
  if ($('kpi-new')) $('kpi-new')!.textContent = String(nuevos);
  if ($('kpi-pipeline-usd')) $('kpi-pipeline-usd')!.textContent = formatMoney(pipeUSD, 'USD');
  if ($('kpi-pipeline-ars')) $('kpi-pipeline-ars')!.textContent = `+ ${formatMoney(pipeARS, 'ARS')} ARS`;
  if ($('kpi-won')) $('kpi-won')!.textContent = String(wonLeads.length);
  if ($('kpi-won-val')) $('kpi-won-val')!.textContent = `${formatMoney(wonUSD, 'USD')} · ${formatMoney(wonARS, 'ARS')}`;

  // Stage bars
  const stagesEl = $('resumen-stages-bars');
  if (stagesEl) {
    stagesEl.innerHTML = STAGE_META.map((st) => {
      const count = leads.filter((l) => l.etapa === st.id).length;
      const pct = total ? Math.round((count / total) * 100) : 0;
      return `
        <div>
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-white">${esc(st.label)}</span>
            <span class="font-mono text-ink-300">${count} (${pct}%)</span>
          </div>
          <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-white/5">
            <div class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background:${st.color}"></div>
          </div>
        </div>`;
    }).join('');
  }

  // Vertical breakdown
  const vertEl = $('resumen-verticals');
  if (vertEl) {
    vertEl.innerHTML = (Object.keys(VERTICAL_LABELS) as LeadVertical[])
      .map((vKey) => {
        const cnt = leads.filter((l) => l.vertical === vKey).length;
        return `
          <div class="rounded-xl border border-white/10 bg-[#080B12] p-3">
            <p class="text-[11px] font-semibold text-ink-400">${esc(VERTICAL_LABELS[vKey])}</p>
            <p class="mt-1 font-display text-xl font-black text-white">${cnt}</p>
          </div>`;
      })
      .join('');
  }

  // Priority actions today
  const prioEl = $('resumen-priority-list');
  if (prioEl) {
    const today = new Date().toISOString().slice(0, 10);
    const urgent = leads
      .filter((l) => l.etapa === 'nuevo' || (l.nextFollowUp && l.nextFollowUp <= today && l.etapa !== 'ganado' && l.etapa !== 'perdido'))
      .slice(0, 6);

    if (!urgent.length) {
      prioEl.innerHTML = '<p class="rounded-xl border border-white/10 bg-[#080B12] p-4 text-xs text-ink-400">Todo al día. No hay seguimientos vencidos ni leads nuevos sin atender.</p>';
    } else {
      prioEl.innerHTML = urgent
        .map((l) => {
          const waClean = (l.whatsapp || '').replace(/\D/g, '');
          const waHref = waClean ? `https://wa.me/${waClean}?text=${encodeURIComponent(`Hola ${l.nombre}! Te escribo de Soluweb por tu consulta de ${l.empresa}.`)}` : '#';
          return `
            <div class="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080B12] p-3.5">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-mono text-[10px] font-bold text-spark">${esc(l.ticketCode || 'LEAD')}</span>
                  <p class="truncate text-sm font-bold text-white">${esc(l.nombre)}</p>
                </div>
                <p class="truncate text-xs text-ink-400">${esc(l.empresa)} · ${esc(VERTICAL_LABELS[l.vertical] || l.vertical)}</p>
              </div>
              <div class="flex shrink-0 gap-1.5">
                ${
                  waClean
                    ? `<a href="${waHref}" target="_blank" rel="noopener" class="rounded-lg bg-[#25D366]/15 px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#25D366] hover:bg-[#25D366]/25">WA</a>`
                    : ''
                }
                <button type="button" data-open-lead="${esc(l.id)}" class="cursor-pointer rounded-lg bg-brand/20 px-2.5 py-1.5 font-mono text-[11px] font-bold text-brand-200 hover:bg-brand hover:text-white">
                  Abrir
                </button>
              </div>
            </div>`;
        })
        .join('');

      prioEl.querySelectorAll<HTMLButtonElement>('[data-open-lead]').forEach((btn) => {
        btn.addEventListener('click', () => openLeadDrawer(btn.getAttribute('data-open-lead')));
      });
    }
  }
}

// ============================================================================
// VIEW 2: CRM KANBAN + TABLE
// ============================================================================
function getFilteredLeads(): Lead[] {
  const q = ($<HTMLInputElement>('crm-search')?.value || '').trim().toLowerCase();
  const vert = $<HTMLSelectElement>('crm-filter-vertical')?.value || '';
  const prio = $<HTMLSelectElement>('crm-filter-priority')?.value || '';

  return leads.filter((l) => {
    if (vert && l.vertical !== vert) return false;
    if (prio && l.prioridad !== prio) return false;
    if (q) {
      const hay = `${l.nombre} ${l.empresa} ${l.whatsapp} ${l.email} ${l.ticketCode || ''} ${(l.servicios || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderCRM() {
  const filtered = getFilteredLeads();
  const kanbanWrap = $('crm-kanban-wrap');
  const tableWrap = $('crm-table-wrap');

  if (crmViewMode === 'kanban') {
    kanbanWrap?.classList.remove('hidden');
    tableWrap?.classList.add('hidden');
  } else {
    kanbanWrap?.classList.add('hidden');
    tableWrap?.classList.remove('hidden');
  }

  // Render Kanban
  if (kanbanWrap) {
    kanbanWrap.innerHTML = STAGE_META.map((st) => {
      const colLeads = filtered.filter((l) => l.etapa === st.id);
      const sumUSD = colLeads.filter((l) => l.moneda === 'USD').reduce((a, b) => a + (b.valorEstimado || 0), 0);
      return `
        <div class="flex min-h-[480px] w-[300px] shrink-0 flex-col rounded-2xl border border-white/10 bg-[#0B0F19] p-3" data-drop-stage="${st.id}">
          <div class="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
            <div class="flex items-center gap-2">
              <span class="size-2.5 rounded-full" style="background:${st.color}"></span>
              <h3 class="text-xs font-extrabold tracking-wide text-white uppercase">${esc(st.label)}</h3>
            </div>
            <span class="rounded-full bg-white/5 px-2 py-0.5 font-mono text-[11px] font-bold text-ink-300">${colLeads.length}</span>
          </div>
          ${sumUSD ? `<p class="mb-2.5 font-mono text-[10px] text-spark">Est. ${formatMoney(sumUSD, 'USD')}</p>` : ''}
          <div class="flex-1 space-y-2.5" data-col-body="${st.id}">
            ${colLeads
              .map((l) => {
                const prioColor =
                  l.prioridad === 'alta'
                    ? 'text-red-300 bg-red-500/15 border-red-500/30'
                    : l.prioridad === 'media'
                    ? 'text-spark bg-spark/10 border-spark/30'
                    : 'text-ink-400 bg-white/5 border-white/10';
                return `
                  <article
                    draggable="true"
                    data-lead-card="${esc(l.id)}"
                    class="cursor-grab rounded-xl border border-white/10 bg-[#121828] p-3.5 transition hover:border-brand/70 active:cursor-grabbing"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono text-[10px] font-bold text-brand-300">${esc(l.ticketCode || 'SW')} ${l.isDemo ? '· DEMO' : ''}</span>
                      <span class="rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${prioColor}">${esc(l.prioridad)}</span>
                    </div>
                    <h4 class="mt-1.5 text-sm font-extrabold text-white">${esc(l.nombre)}</h4>
                    <p class="text-xs text-ink-400">${esc(l.empresa)}</p>
                    <p class="mt-2 line-clamp-1 font-mono text-[10px] text-ink-300">${esc(VERTICAL_LABELS[l.vertical] || l.vertical)}</p>
                    <div class="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-2.5">
                      <span class="font-mono text-xs font-bold text-emerald-400">${formatMoney(l.valorEstimado, l.moneda)}</span>
                      <div class="flex items-center gap-1.5">
                        <select data-quick-stage="${esc(l.id)}" aria-label="Cambiar etapa" class="rounded bg-[#080B12] px-1.5 py-1 font-mono text-[10px] text-ink-300 border border-white/10">
                          ${STAGE_META.map((opt) => `<option value="${opt.id}" ${opt.id === l.etapa ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                        </select>
                        <button type="button" data-open-lead="${esc(l.id)}" class="cursor-pointer rounded bg-brand/20 px-2 py-1 font-mono text-[10px] font-bold text-white hover:bg-brand">
                          Ficha
                        </button>
                      </div>
                    </div>
                  </article>`;
              })
              .join('')}
          </div>
        </div>`;
    }).join('');

    // Drag & Drop handlers
    kanbanWrap.querySelectorAll<HTMLElement>('[data-lead-card]').forEach((card) => {
      card.addEventListener('dragstart', () => {
        draggedLeadId = card.getAttribute('data-lead-card');
        card.classList.add('opacity-50');
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('opacity-50');
        draggedLeadId = null;
      });
    });

    kanbanWrap.querySelectorAll<HTMLElement>('[data-drop-stage]').forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('border-brand');
      });
      col.addEventListener('dragleave', () => col.classList.remove('border-brand'));
      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.classList.remove('border-brand');
        const nextStage = col.getAttribute('data-drop-stage') as LeadStage;
        if (draggedLeadId && nextStage) {
          await updateLeadStage(draggedLeadId, nextStage);
          renderResumen();
          renderCRM();
          showToast('Etapa actualizada');
        }
      });
    });

    kanbanWrap.querySelectorAll<HTMLSelectElement>('[data-quick-stage]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const id = sel.getAttribute('data-quick-stage');
        if (id) {
          await updateLeadStage(id, sel.value as LeadStage);
          renderResumen();
          renderCRM();
        }
      });
    });

    kanbanWrap.querySelectorAll<HTMLButtonElement>('[data-open-lead]').forEach((btn) => {
      btn.addEventListener('click', () => openLeadDrawer(btn.getAttribute('data-open-lead')));
    });
  }

  // Render Table
  const tbody = $('crm-table-body');
  if (tbody) {
    tbody.innerHTML = filtered.length
      ? filtered
          .map(
            (l) => `
          <tr class="hover:bg-white/[0.02]">
            <td class="p-4">
              <p class="font-bold text-white">${esc(l.nombre)} <span class="font-mono text-[10px] text-brand-300">${esc(l.ticketCode || '')}</span></p>
              <p class="text-ink-400">${esc(l.empresa)}</p>
            </td>
            <td class="p-4 font-mono text-[11px] text-ink-300">${esc(VERTICAL_LABELS[l.vertical] || l.vertical)}</td>
            <td class="p-4">
              <select data-table-stage="${esc(l.id)}" class="rounded-lg border border-white/10 bg-[#07090F] px-2.5 py-1.5 text-xs text-white">
                ${STAGE_META.map((opt) => `<option value="${opt.id}" ${opt.id === l.etapa ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
              </select>
            </td>
            <td class="p-4 uppercase font-mono font-bold ${l.prioridad === 'alta' ? 'text-red-300' : l.prioridad === 'media' ? 'text-spark' : 'text-ink-400'}">${esc(l.prioridad)}</td>
            <td class="p-4 font-mono font-bold text-emerald-400">${formatMoney(l.valorEstimado, l.moneda)}</td>
            <td class="p-4 font-mono text-ink-300">${esc(l.whatsapp || '—')}</td>
            <td class="p-4 text-right">
              <button type="button" data-open-lead="${esc(l.id)}" class="cursor-pointer rounded-lg bg-brand/20 px-3 py-1.5 font-mono text-xs font-bold text-white hover:bg-brand">
                Abrir ficha
              </button>
            </td>
          </tr>`
          )
          .join('')
      : '<tr><td colspan="7" class="p-8 text-center text-ink-400">No hay leads que coincidan con el filtro actual.</td></tr>';

    tbody.querySelectorAll<HTMLSelectElement>('[data-table-stage]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const id = sel.getAttribute('data-table-stage');
        if (id) {
          await updateLeadStage(id, sel.value as LeadStage);
          renderResumen();
          renderCRM();
        }
      });
    });

    tbody.querySelectorAll<HTMLButtonElement>('[data-open-lead]').forEach((btn) => {
      btn.addEventListener('click', () => openLeadDrawer(btn.getAttribute('data-open-lead')));
    });
  }
}

function initCRMControls() {
  $('crm-mode-kanban')?.addEventListener('click', () => {
    crmViewMode = 'kanban';
    $('crm-mode-kanban')?.classList.add('bg-brand', 'text-white');
    $('crm-mode-kanban')?.classList.remove('text-ink-400');
    $('crm-mode-table')?.classList.remove('bg-brand', 'text-white');
    $('crm-mode-table')?.classList.add('text-ink-400');
    renderCRM();
  });

  $('crm-mode-table')?.addEventListener('click', () => {
    crmViewMode = 'table';
    $('crm-mode-table')?.classList.add('bg-brand', 'text-white');
    $('crm-mode-table')?.classList.remove('text-ink-400');
    $('crm-mode-kanban')?.classList.remove('bg-brand', 'text-white');
    $('crm-mode-kanban')?.classList.add('text-ink-400');
    renderCRM();
  });

  $('crm-search')?.addEventListener('input', renderCRM);
  $('crm-filter-vertical')?.addEventListener('change', renderCRM);
  $('crm-filter-priority')?.addEventListener('change', renderCRM);

  $('btn-clear-demos')?.addEventListener('click', () => {
    leads = clearDemoLeads();
    renderResumen();
    renderCRM();
    $('btn-clear-demos')?.classList.add('hidden');
    showToast('Leads de ejemplo eliminados');
  });

  $('btn-export-csv')?.addEventListener('click', () => {
    downloadFile(`soluweb-leads-${new Date().toISOString().slice(0, 10)}.csv`, exportLeadsCSV(leads), 'text/csv;charset=utf-8');
  });

  $('btn-export-json')?.addEventListener('click', () => {
    downloadFile(`soluweb-leads-${new Date().toISOString().slice(0, 10)}.json`, exportLeadsJSON(leads), 'application/json');
  });

  $<HTMLInputElement>('input-import-json')?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      leads = importLeadsJSON(txt);
      renderResumen();
      renderCRM();
      showToast(`Leads importados (${leads.length} en total)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error importando JSON', true);
    }
  });
}

// ============================================================================
// LEAD SLIDE-OVER DRAWER
// ============================================================================
function interpolateTemplate(body: string, lead: Lead): string {
  return body
    .replace(/\{nombre\}/g, lead.nombre || 'Hola')
    .replace(/\{empresa\}/g, lead.empresa || 'tu proyecto')
    .replace(/\{servicios\}/g, (lead.servicios || []).join(', ') || 'nuestras soluciones');
}

function renderNotes(lead: Lead) {
  const list = $('dl-notes-list');
  if (!list) return;
  const notes = lead.notas || [];
  list.innerHTML = notes.length
    ? notes
        .map(
          (n) => `
      <div class="rounded-xl border border-white/10 bg-[#07090F] p-3 text-xs">
        <div class="flex items-center justify-between font-mono text-[10px] text-ink-400">
          <span>${esc(n.author || 'Equipo')}</span>
          <span>${new Date(n.createdAt).toLocaleString('es-AR')}</span>
        </div>
        <p class="mt-1.5 text-ink-200">${esc(n.text)}</p>
      </div>`
        )
        .join('')
    : '<p class="text-xs text-ink-500">Sin notas todavía.</p>';
}

function openLeadDrawer(leadId: string | null) {
  activeLeadId = leadId;
  const backdrop = $('lead-drawer-backdrop');
  if (!backdrop) return;
  backdrop.classList.remove('hidden');

  const existing = leadId ? leads.find((l) => l.id === leadId) : null;
  const isNew = !existing;

  if ($('drawer-ticket')) $('drawer-ticket')!.textContent = existing ? existing.ticketCode || existing.id : 'NUEVO LEAD';
  if ($('drawer-title')) $('drawer-title')!.textContent = existing ? existing.nombre : 'Crear Nuevo Lead';

  $<HTMLInputElement>('dl-nombre')!.value = existing?.nombre || '';
  $<HTMLInputElement>('dl-empresa')!.value = existing?.empresa || '';
  $<HTMLInputElement>('dl-whatsapp')!.value = existing?.whatsapp || '';
  $<HTMLInputElement>('dl-email')!.value = existing?.email || '';
  $<HTMLSelectElement>('dl-etapa')!.value = existing?.etapa || 'nuevo';
  $<HTMLSelectElement>('dl-vertical')!.value = existing?.vertical || 'web-autor';
  $<HTMLSelectElement>('dl-prioridad')!.value = existing?.prioridad || 'alta';
  $<HTMLSelectElement>('dl-moneda')!.value = existing?.moneda || 'USD';
  $<HTMLInputElement>('dl-valor')!.value = String(existing?.valorEstimado ?? 1500);
  $<HTMLInputElement>('dl-followup')!.value = existing?.nextFollowUp || new Date().toISOString().slice(0, 10);
  $<HTMLTextAreaElement>('dl-mensaje')!.value = existing?.mensaje || '';

  document.querySelectorAll<HTMLInputElement>('input[name="dl-svc"]').forEach((chk) => {
    chk.checked = Boolean(existing?.servicios?.includes(chk.value));
  });

  $('dl-delete-btn')?.classList.toggle('hidden', isNew);
  $('drawer-wa-box')?.classList.toggle('hidden', isNew);
  $('drawer-notes-box')?.classList.toggle('hidden', isNew);

  if (existing) {
    renderNotes(existing);
    const tplSel = $<HTMLSelectElement>('dl-wa-tpl-select');
    const waPrev = $<HTMLTextAreaElement>('dl-wa-preview');
    if (tplSel && waPrev) {
      tplSel.innerHTML = crmSettings.templates
        .map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`)
        .join('');
      const firstTpl = crmSettings.templates[0];
      waPrev.value = firstTpl ? interpolateTemplate(firstTpl.body, existing) : '';
    }
  }
}

function initDrawer() {
  $('btn-new-lead')?.addEventListener('click', () => openLeadDrawer(null));
  $('drawer-close')?.addEventListener('click', () => $('lead-drawer-backdrop')?.classList.add('hidden'));
  $('lead-drawer-backdrop')?.addEventListener('click', (e) => {
    if (e.target === $('lead-drawer-backdrop')) $('lead-drawer-backdrop')?.classList.add('hidden');
  });

  $('dl-wa-tpl-select')?.addEventListener('change', () => {
    const lead = activeLeadId ? leads.find((l) => l.id === activeLeadId) : null;
    if (!lead) return;
    const tplId = $<HTMLSelectElement>('dl-wa-tpl-select')?.value;
    const tpl = crmSettings.templates.find((t) => t.id === tplId);
    const waPrev = $<HTMLTextAreaElement>('dl-wa-preview');
    if (tpl && waPrev) waPrev.value = interpolateTemplate(tpl.body, lead);
  });

  $('dl-send-wa-btn')?.addEventListener('click', async () => {
    const lead = activeLeadId ? leads.find((l) => l.id === activeLeadId) : null;
    if (!lead) return;
    const phone = (lead.whatsapp || '').replace(/\D/g, '');
    if (!phone) return showToast('Este lead no tiene WhatsApp cargado', true);
    const msg = $<HTMLTextAreaElement>('dl-wa-preview')?.value || '';
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');

    const tplName = $<HTMLSelectElement>('dl-wa-tpl-select')?.selectedOptions?.[0]?.textContent || 'Plantilla';
    const nextStage: LeadStage = lead.etapa === 'nuevo' ? 'contactado' : lead.etapa;
    const updated = await saveLead({
      ...lead,
      etapa: nextStage,
      lastContactAt: new Date().toISOString(),
    });
    const withNote = await addLeadNote(updated.id, `WhatsApp enviado (${tplName}): "${msg.slice(0, 90)}..."`, 'WhatsApp 1-Clic');
    if (withNote) {
      leads = getLocalLeads();
      renderNotes(withNote);
      renderResumen();
      renderCRM();
      showToast('WhatsApp abierto y contacto registrado');
    }
  });

  $('dl-add-note-btn')?.addEventListener('click', async () => {
    if (!activeLeadId) return;
    const inp = $<HTMLInputElement>('dl-note-input');
    const txt = inp?.value.trim() || '';
    if (!txt) return;
    const updated = await addLeadNote(activeLeadId, txt, 'Cristian');
    if (inp) inp.value = '';
    if (updated) {
      leads = getLocalLeads();
      renderNotes(updated);
      showToast('Nota agregada al historial');
    }
  });

  $('dl-delete-btn')?.addEventListener('click', async () => {
    if (!activeLeadId) return;
    if (!confirm('¿Eliminar este lead definitivamente?')) return;
    await deleteLead(activeLeadId);
    leads = getLocalLeads();
    $('lead-drawer-backdrop')?.classList.add('hidden');
    renderResumen();
    renderCRM();
    showToast('Lead eliminado');
  });

  $('drawer-lead-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const existing = activeLeadId ? leads.find((l) => l.id === activeLeadId) : null;
    const nombre = ($<HTMLInputElement>('dl-nombre')?.value || '').trim();
    if (!nombre) return showToast('El nombre es obligatorio', true);

    const selectedSvcs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="dl-svc"]:checked')).map((c) => c.value);
    const now = new Date().toISOString();

    const payload: Lead = {
      id: existing?.id || uid('lead'),
      ticketCode: existing?.ticketCode || `SW-${Math.floor(1000 + Math.random() * 9000)}`,
      nombre,
      empresa: ($<HTMLInputElement>('dl-empresa')?.value || '').trim() || 'Proyecto independiente',
      whatsapp: ($<HTMLInputElement>('dl-whatsapp')?.value || '').trim(),
      email: ($<HTMLInputElement>('dl-email')?.value || '').trim(),
      etapa: ($<HTMLSelectElement>('dl-etapa')?.value as LeadStage) || 'nuevo',
      vertical: ($<HTMLSelectElement>('dl-vertical')?.value as LeadVertical) || 'web-autor',
      prioridad: ($<HTMLSelectElement>('dl-prioridad')?.value as LeadPriority) || 'media',
      moneda: ($<HTMLSelectElement>('dl-moneda')?.value as 'ARS' | 'USD') || 'USD',
      valorEstimado: Number($<HTMLInputElement>('dl-valor')?.value || 0),
      presupuesto: `${$<HTMLSelectElement>('dl-moneda')?.value} ${$<HTMLInputElement>('dl-valor')?.value}`,
      nextFollowUp: $<HTMLInputElement>('dl-followup')?.value || '',
      servicios: selectedSvcs.length ? selectedSvcs : ['Consulta general'],
      origen: existing?.origen || 'Panel CRM Manual',
      mensaje: ($<HTMLTextAreaElement>('dl-mensaje')?.value || '').trim(),
      notas: existing?.notas || [],
      lastContactAt: existing?.lastContactAt,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      isDemo: existing?.isDemo,
      cloudSynced: existing?.cloudSynced,
    };

    const saved = await saveLead(payload);
    leads = getLocalLeads();
    renderResumen();
    renderCRM();
    openLeadDrawer(saved.id);
    showToast(existing ? 'Lead actualizado' : 'Nuevo lead creado');
  });
}

// ============================================================================
// VIEW 3: MANEJO DE LA WEB (CMS EN VIVO)
// ============================================================================
function renderCMSForm() {
  $<HTMLInputElement>('cms-ann-enabled')!.checked = Boolean(cmsConfig.announcement.enabled);
  $<HTMLInputElement>('cms-ann-tag')!.value = cmsConfig.announcement.tag;
  $<HTMLInputElement>('cms-ann-text')!.value = cmsConfig.announcement.text;
  $<HTMLInputElement>('cms-ann-cta')!.value = cmsConfig.announcement.ctaLabel;
  $<HTMLInputElement>('cms-ann-href')!.value = cmsConfig.announcement.ctaHref;

  $<HTMLInputElement>('cms-contact-wa')!.value = cmsConfig.contact.whatsapp;
  $<HTMLInputElement>('cms-contact-wadisp')!.value = cmsConfig.contact.whatsappDisplay;
  $<HTMLInputElement>('cms-contact-email')!.value = cmsConfig.contact.email;
  $<HTMLInputElement>('cms-contact-loc')!.value = cmsConfig.contact.location;
  $<HTMLInputElement>('cms-social-ig')!.value = cmsConfig.contact.instagram;
  $<HTMLInputElement>('cms-social-yt')!.value = cmsConfig.contact.youtube;
  $<HTMLInputElement>('cms-social-li')!.value = cmsConfig.contact.linkedin;
  $<HTMLInputElement>('cms-social-tt')!.value = cmsConfig.contact.tiktok;

  $<HTMLInputElement>('cms-hero-badge')!.value = cmsConfig.hero.badge;
  $<HTMLInputElement>('cms-hero-l1')!.value = cmsConfig.hero.titleLine1;
  $<HTMLInputElement>('cms-hero-hl')!.value = cmsConfig.hero.titleHighlight;
  $<HTMLInputElement>('cms-hero-l2')!.value = cmsConfig.hero.titleLine2;
  $<HTMLTextAreaElement>('cms-hero-sub')!.value = cmsConfig.hero.subtitle;
  $<HTMLInputElement>('cms-hero-cta1')!.value = cmsConfig.hero.primaryCta;
  $<HTMLInputElement>('cms-hero-cta2')!.value = cmsConfig.hero.secondaryCta;

  $<HTMLInputElement>('cms-seo-title')!.value = cmsConfig.seo.title;
  $<HTMLInputElement>('cms-seo-desc')!.value = cmsConfig.seo.description;

  // Services Editor
  const svcWrap = $('cms-services-editor');
  if (svcWrap) {
    svcWrap.innerHTML = SERVICES.map((s) => {
      const ov = cmsConfig.servicesOverrides[s.id] || {};
      return `
        <div class="rounded-xl border border-white/10 bg-[#07090F] p-4 space-y-2.5" data-cms-svc-box="${esc(s.id)}">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[11px] font-bold text-brand-300">${esc(s.indexCode)}</span>
            <div class="flex items-center gap-3 text-xs">
              <label class="flex items-center gap-1 cursor-pointer text-spark">
                <input type="checkbox" data-svc-field="featured" ${ov.featured ?? s.featured ? 'checked' : ''} class="accent-brand" />
                Destacado
              </label>
              <label class="flex items-center gap-1 cursor-pointer text-ink-300">
                <input type="checkbox" data-svc-field="hidden" ${ov.hidden ? 'checked' : ''} class="accent-brand" />
                Ocultar
              </label>
            </div>
          </div>
          <input data-svc-field="title" value="${esc(ov.title || s.title)}" class="w-full rounded-lg border border-white/10 bg-[#0D121F] px-3 py-1.5 text-xs font-bold text-white" />
          <div class="grid grid-cols-2 gap-2">
            <input data-svc-field="needTag" value="${esc(ov.needTag || s.needTag)}" placeholder="Need tag" class="rounded-lg border border-white/10 bg-[#0D121F] px-2.5 py-1.5 text-[11px] text-ink-200" />
            <input data-svc-field="impactMetric" value="${esc(ov.impactMetric || s.impactMetric)}" placeholder="Métrica impacto" class="rounded-lg border border-white/10 bg-[#0D121F] px-2.5 py-1.5 text-[11px] text-spark" />
          </div>
          <textarea data-svc-field="description" rows="2" class="w-full rounded-lg border border-white/10 bg-[#0D121F] px-2.5 py-1.5 text-xs text-ink-300">${esc(ov.description || s.description)}</textarea>
        </div>`;
    }).join('');
  }

  // Cases Editor
  renderCMSCases();
  // FAQs Editor
  renderCMSFaqs();
}

function renderCMSCases() {
  const wrap = $('cms-cases-editor');
  if (!wrap) return;
  wrap.innerHTML = cmsConfig.portfolioCases
    .map(
      (c, i) => `
    <div class="rounded-xl border border-white/10 bg-[#07090F] p-3.5 space-y-2" data-case-idx="${i}">
      <div class="flex items-center justify-between gap-2">
        <input data-case-f="tag" value="${esc(c.tag)}" class="w-40 rounded bg-[#0D121F] px-2 py-1 font-mono text-[10px] font-bold text-brand-300 border border-white/10" />
        <div class="flex items-center gap-3 text-xs">
          <label class="flex items-center gap-1 cursor-pointer text-emerald-400">
            <input type="checkbox" data-case-f="visible" ${c.visible !== false ? 'checked' : ''} class="accent-brand" /> Visible
          </label>
          <button type="button" data-del-case="${i}" class="cursor-pointer font-mono text-[11px] text-red-400 hover:underline">Borrar</button>
        </div>
      </div>
      <input data-case-f="title" value="${esc(c.title)}" class="w-full rounded bg-[#0D121F] px-2.5 py-1.5 text-xs font-bold text-white border border-white/10" />
      <div class="grid grid-cols-2 gap-2">
        <input data-case-f="vertical" value="${esc(c.vertical)}" placeholder="Vertical" class="rounded bg-[#0D121F] px-2.5 py-1 text-[11px] text-ink-300 border border-white/10" />
        <input data-case-f="metric" value="${esc(c.metric)}" placeholder="Resultado" class="rounded bg-[#0D121F] px-2.5 py-1 text-[11px] text-spark border border-white/10" />
      </div>
      <textarea data-case-f="summary" rows="2" class="w-full rounded bg-[#0D121F] px-2.5 py-1.5 text-xs text-ink-300 border border-white/10">${esc(c.summary)}</textarea>
    </div>`
    )
    .join('');

  wrap.querySelectorAll<HTMLButtonElement>('[data-del-case]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.getAttribute('data-del-case'));
      cmsConfig.portfolioCases.splice(idx, 1);
      renderCMSCases();
    });
  });
}

function renderCMSFaqs() {
  const wrap = $('cms-faqs-editor');
  if (!wrap) return;
  wrap.innerHTML = cmsConfig.customFaqs
    .map(
      (f, i) => `
    <div class="rounded-xl border border-white/10 bg-[#07090F] p-3.5 space-y-2" data-faq-idx="${i}">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono text-[10px] text-ink-400">PREGUNTA #${i + 1}</span>
        <button type="button" data-del-faq="${i}" class="cursor-pointer font-mono text-[11px] text-red-400 hover:underline">Borrar</button>
      </div>
      <input data-faq-f="q" value="${esc(f.q)}" class="w-full rounded bg-[#0D121F] px-2.5 py-1.5 text-xs font-bold text-white border border-white/10" />
      <textarea data-faq-f="a" rows="2" class="w-full rounded bg-[#0D121F] px-2.5 py-1.5 text-xs text-ink-300 border border-white/10">${esc(f.a)}</textarea>
    </div>`
    )
    .join('');

  wrap.querySelectorAll<HTMLButtonElement>('[data-del-faq]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.getAttribute('data-del-faq'));
      cmsConfig.customFaqs.splice(idx, 1);
      renderCMSFaqs();
    });
  });
}

function collectCMSFromForm(): SiteCMSConfig {
  const next: SiteCMSConfig = {
    announcement: {
      enabled: $<HTMLInputElement>('cms-ann-enabled')!.checked,
      tag: $<HTMLInputElement>('cms-ann-tag')!.value.trim(),
      text: $<HTMLInputElement>('cms-ann-text')!.value.trim(),
      ctaLabel: $<HTMLInputElement>('cms-ann-cta')!.value.trim(),
      ctaHref: $<HTMLInputElement>('cms-ann-href')!.value.trim() || '/#laboratorio',
    },
    hero: {
      badge: $<HTMLInputElement>('cms-hero-badge')!.value.trim(),
      titleLine1: $<HTMLInputElement>('cms-hero-l1')!.value.trim(),
      titleHighlight: $<HTMLInputElement>('cms-hero-hl')!.value.trim(),
      titleLine2: $<HTMLInputElement>('cms-hero-l2')!.value.trim(),
      subtitle: $<HTMLTextAreaElement>('cms-hero-sub')!.value.trim(),
      primaryCta: $<HTMLInputElement>('cms-hero-cta1')!.value.trim(),
      secondaryCta: $<HTMLInputElement>('cms-hero-cta2')!.value.trim(),
    },
    contact: {
      whatsapp: $<HTMLInputElement>('cms-contact-wa')!.value.trim(),
      whatsappDisplay: $<HTMLInputElement>('cms-contact-wadisp')!.value.trim(),
      email: $<HTMLInputElement>('cms-contact-email')!.value.trim(),
      location: $<HTMLInputElement>('cms-contact-loc')!.value.trim(),
      instagram: $<HTMLInputElement>('cms-social-ig')!.value.trim(),
      youtube: $<HTMLInputElement>('cms-social-yt')!.value.trim(),
      linkedin: $<HTMLInputElement>('cms-social-li')!.value.trim(),
      tiktok: $<HTMLInputElement>('cms-social-tt')!.value.trim(),
    },
    seo: {
      title: $<HTMLInputElement>('cms-seo-title')!.value.trim(),
      description: $<HTMLInputElement>('cms-seo-desc')!.value.trim(),
    },
    servicesOverrides: {},
    portfolioCases: [],
    customFaqs: [],
    updatedAt: new Date().toISOString(),
  };

  document.querySelectorAll<HTMLElement>('[data-cms-svc-box]').forEach((box) => {
    const id = box.getAttribute('data-cms-svc-box')!;
    next.servicesOverrides[id] = {
      featured: box.querySelector<HTMLInputElement>('[data-svc-field="featured"]')?.checked,
      hidden: box.querySelector<HTMLInputElement>('[data-svc-field="hidden"]')?.checked,
      title: box.querySelector<HTMLInputElement>('[data-svc-field="title"]')?.value.trim(),
      needTag: box.querySelector<HTMLInputElement>('[data-svc-field="needTag"]')?.value.trim(),
      impactMetric: box.querySelector<HTMLInputElement>('[data-svc-field="impactMetric"]')?.value.trim(),
      description: box.querySelector<HTMLTextAreaElement>('[data-svc-field="description"]')?.value.trim(),
    };
  });

  document.querySelectorAll<HTMLElement>('[data-case-idx]').forEach((box, idx) => {
    const orig = cmsConfig.portfolioCases[idx];
    next.portfolioCases.push({
      id: orig?.id || uid('case'),
      tag: box.querySelector<HTMLInputElement>('[data-case-f="tag"]')?.value.trim() || 'PROYECTO',
      title: box.querySelector<HTMLInputElement>('[data-case-f="title"]')?.value.trim() || '',
      vertical: box.querySelector<HTMLInputElement>('[data-case-f="vertical"]')?.value.trim() || '',
      metric: box.querySelector<HTMLInputElement>('[data-case-f="metric"]')?.value.trim() || '',
      summary: box.querySelector<HTMLTextAreaElement>('[data-case-f="summary"]')?.value.trim() || '',
      url: orig?.url || '#contacto',
      visible: box.querySelector<HTMLInputElement>('[data-case-f="visible"]')?.checked ?? true,
    });
  });

  document.querySelectorAll<HTMLElement>('[data-faq-idx]').forEach((box) => {
    const q = box.querySelector<HTMLInputElement>('[data-faq-f="q"]')?.value.trim() || '';
    const a = box.querySelector<HTMLTextAreaElement>('[data-faq-f="a"]')?.value.trim() || '';
    if (q && a) next.customFaqs.push({ q, a });
  });

  return next;
}

function initCMSControls() {
  $('btn-cms-add-case')?.addEventListener('click', () => {
    cmsConfig.portfolioCases.push({
      id: uid('case'),
      tag: 'NUEVO PROYECTO',
      title: 'Título del Proyecto / Sistema',
      vertical: 'Medios / Empresa',
      metric: 'Resultado destacado',
      summary: 'Descripción breve de la solución implementada.',
      url: '#contacto',
      visible: true,
    });
    renderCMSCases();
  });

  $('btn-cms-add-faq')?.addEventListener('click', () => {
    cmsConfig.customFaqs.push({
      q: 'Nueva pregunta frecuente',
      a: 'Respuesta clara y directa para tus clientes.',
    });
    renderCMSFaqs();
  });

  $('btn-cms-save')?.addEventListener('click', async () => {
    cmsConfig = collectCMSFromForm();
    const res = await savePublishedCMSConfig(cmsConfig);
    showToast(
      res.cloudSaved
        ? 'Cambios publicados en Firestore Cloud y visibles en la web.'
        : 'Cambios guardados en este navegador. Iniciá sesión con Google para publicar en Cloud.'
    );
  });

  $('btn-cms-export')?.addEventListener('click', () => {
    cmsConfig = collectCMSFromForm();
    downloadFile('soluweb-cms-config.json', JSON.stringify(cmsConfig, null, 2), 'application/json');
  });

  $('btn-cms-reset')?.addEventListener('click', async () => {
    if (!confirm('¿Restaurar todos los textos y configuraciones de la web a los originales?')) return;
    cmsConfig = getDefaultCMSConfig();
    renderCMSForm();
    await savePublishedCMSConfig(cmsConfig);
    showToast('Configuración restaurada a valores originales.');
  });
}

// ============================================================================
// VIEW 4: AUTOMATIZACIONES & CONFIG
// ============================================================================
function renderTemplatesEditor() {
  const wrap = $('cfg-templates-editor');
  if (!wrap) return;
  wrap.innerHTML = crmSettings.templates
    .map(
      (t, i) => `
    <div class="rounded-xl border border-white/10 bg-[#07090F] p-4 space-y-2.5" data-tpl-idx="${i}">
      <div class="flex items-center justify-between gap-2">
        <input data-tpl-f="name" value="${esc(t.name)}" class="flex-1 rounded bg-[#0D121F] px-2.5 py-1.5 text-xs font-bold text-white border border-white/10" />
        <button type="button" data-del-tpl="${i}" class="cursor-pointer font-mono text-[11px] text-red-400 hover:underline">Borrar</button>
      </div>
      <textarea data-tpl-f="body" rows="3" class="w-full rounded bg-[#0D121F] px-2.5 py-1.5 text-xs text-ink-200 border border-white/10">${esc(t.body)}</textarea>
    </div>`
    )
    .join('');

  wrap.querySelectorAll<HTMLButtonElement>('[data-del-tpl]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.getAttribute('data-del-tpl'));
      crmSettings.templates.splice(idx, 1);
      renderTemplatesEditor();
    });
  });
}

function renderConfigForm() {
  $<HTMLInputElement>('cfg-webhook-enabled')!.checked = Boolean(crmSettings.webhookEnabled);
  $<HTMLInputElement>('cfg-webhook-url')!.value = crmSettings.webhookUrl || '';
  renderTemplatesEditor();
}

function collectConfigFromForm(): CRMSettings {
  const templates: CRMSettings['templates'] = [];
  document.querySelectorAll<HTMLElement>('[data-tpl-idx]').forEach((box, i) => {
    const name = box.querySelector<HTMLInputElement>('[data-tpl-f="name"]')?.value.trim() || `Plantilla ${i + 1}`;
    const body = box.querySelector<HTMLTextAreaElement>('[data-tpl-f="body"]')?.value.trim() || '';
    if (body) templates.push({ id: crmSettings.templates[i]?.id || uid('tpl'), name, stage: 'nuevo', body });
  });
  return {
    webhookEnabled: $<HTMLInputElement>('cfg-webhook-enabled')!.checked,
    webhookUrl: $<HTMLInputElement>('cfg-webhook-url')!.value.trim(),
    templates,
  };
}

function initConfigControls() {
  $('btn-add-template')?.addEventListener('click', () => {
    crmSettings.templates.push({
      id: uid('tpl'),
      name: 'Nueva Plantilla WhatsApp',
      stage: 'nuevo',
      body: 'Hola {nombre}! Te contactamos de Soluweb por tu proyecto en {empresa}.',
    });
    renderTemplatesEditor();
  });

  $('btn-save-config')?.addEventListener('click', async () => {
    crmSettings = collectConfigFromForm();
    await saveCRMSettings(crmSettings);
    showToast('Configuración de automatizaciones y plantillas guardada.');
  });

  $('btn-test-webhook')?.addEventListener('click', async () => {
    const url = $<HTMLInputElement>('cfg-webhook-url')?.value.trim() || '';
    if (!url) return showToast('Ingresá una Webhook URL primero', true);
    const ok = await triggerWebhook(url, {
      event: 'lead.test',
      lead: {
        ticketCode: 'SW-TEST',
        nombre: 'Prueba Soluweb',
        empresa: 'Estudio Demo',
        vertical: 'medios-streamers',
        servicios: ['Clipeadores y Noticias Automáticas con IA'],
      },
    });
    showToast(ok ? 'Webhook de prueba recibido correctamente (HTTP 200).' : 'No se pudo conectar (verificá CORS/URL de n8n).', !ok);
  });

  const syncHandler = async () => {
    const res = await syncLocalLeadsToCloud();
    showToast(`Sincronización finalizada: ${res.synced} subidos, ${res.failed} pendientes.`);
    startLeadsSubscription();
  };

  $('btn-sync-cloud')?.addEventListener('click', syncHandler);
  $('btn-force-sync')?.addEventListener('click', syncHandler);
}

// ============================================================================
// BOOTSTRAP
// ============================================================================
initAuth();
initTabs();
initCRMControls();
initDrawer();
initCMSControls();
initConfigControls();
