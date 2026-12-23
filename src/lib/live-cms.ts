import { loadPublishedCMSConfig, trackPublicEvent, type SiteCMSConfig } from './crm-store';

function escHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function initLiveCMS(): Promise<void> {
  if (typeof window === 'undefined') return;

  // Bind public funnel tracking on CTA & interactive clicks
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const trackEl = target?.closest?.('[data-track]') as HTMLElement | null;
    if (trackEl) {
      const evtType = trackEl.getAttribute('data-track') || 'cta_click';
      const evtLabel = trackEl.getAttribute('data-track-label') || trackEl.textContent?.trim().slice(0, 60) || '';
      void trackPublicEvent(evtType, evtLabel);
    }
  });

  let cfg: SiteCMSConfig;
  try {
    cfg = await loadPublishedCMSConfig();
  } catch {
    return;
  }

  // Only overwrite DOM if user actually saved a custom config or Firestore published config exists
  const hasLocal = Boolean(localStorage.getItem('soluweb_cms_config_v1'));
  if (!hasLocal && !cfg.updatedAt) return;

  // 1. SEO head updates (live sync)
  if (cfg.seo?.title) document.title = cfg.seo.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && cfg.seo?.description) metaDesc.setAttribute('content', cfg.seo.description);

  // 2. Announcement bar
  const annBar = document.getElementById('cms-announcement-bar');
  if (annBar && cfg.announcement) {
    if (!cfg.announcement.enabled) {
      annBar.classList.add('hidden');
    } else {
      annBar.classList.remove('hidden');
      const tagEl = annBar.querySelector('[data-cms="ann-tag"]');
      const txtEl = annBar.querySelector('[data-cms="ann-text"]');
      const ctaEl = annBar.querySelector('[data-cms="ann-cta"]') as HTMLAnchorElement | null;
      if (tagEl) tagEl.textContent = cfg.announcement.tag;
      if (txtEl) txtEl.textContent = cfg.announcement.text;
      if (ctaEl) {
        ctaEl.textContent = cfg.announcement.ctaLabel;
        ctaEl.href = cfg.announcement.ctaHref || '/#demo';
      }
    }
  }

  // 3. Hero copy
  const setTxt = (selector: string, val?: string) => {
    if (!val) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.textContent = val;
    });
  };
  setTxt('[data-cms="hero-badge"]', cfg.hero?.badge);
  setTxt('[data-cms="hero-line1"]', cfg.hero?.titleLine1);
  setTxt('[data-cms="hero-highlight"]', cfg.hero?.titleHighlight);
  setTxt('[data-cms="hero-line2"]', cfg.hero?.titleLine2);
  setTxt('[data-cms="hero-subtitle"]', cfg.hero?.subtitle);
  setTxt('[data-cms="hero-cta-primary"]', cfg.hero?.primaryCta);
  setTxt('[data-cms="hero-cta-secondary"]', cfg.hero?.secondaryCta);

  // 4. Contact & Socials
  if (cfg.contact) {
    setTxt('[data-cms="contact-wa-display"]', cfg.contact.whatsappDisplay);
    setTxt('[data-cms="contact-email"]', cfg.contact.email);
    setTxt('[data-cms="contact-location"]', cfg.contact.location);

    const waClean = (cfg.contact.whatsapp || '').replace(/\D/g, '');
    if (waClean) {
      document.querySelectorAll<HTMLAnchorElement>('[data-cms-wa]').forEach((a) => {
        const msg = a.getAttribute('data-cms-wa-text') || 'Hola Soluweb! Quiero iniciar un proyecto con ustedes.';
        a.href = `https://wa.me/${waClean}?text=${encodeURIComponent(msg)}`;
      });
    }
    document.querySelectorAll<HTMLAnchorElement>('[data-cms-mailto]').forEach((a) => {
      if (cfg.contact.email) a.href = `mailto:${cfg.contact.email}`;
    });

    const socialMap: Record<string, string> = {
      instagram: cfg.contact.instagram,
      youtube: cfg.contact.youtube,
      linkedin: cfg.contact.linkedin,
      tiktok: cfg.contact.tiktok,
    };
    Object.entries(socialMap).forEach(([net, url]) => {
      const el = document.querySelector<HTMLAnchorElement>(`[data-cms-social="${net}"]`);
      if (el) {
        if (url && url.trim()) {
          el.href = url.trim();
          el.classList.remove('hidden');
        } else {
          el.classList.add('hidden');
        }
      }
    });
  }

  // 5. Services Overrides
  if (cfg.servicesOverrides) {
    Object.entries(cfg.servicesOverrides).forEach(([id, ov]) => {
      const card = document.querySelector<HTMLElement>(`article[data-service-id="${id}"]`);
      if (!card || !ov) return;
      if (ov.hidden) {
        card.classList.add('hidden');
      } else {
        card.classList.remove('hidden');
      }
      const titleEl = card.querySelector('[data-cms-svc="title"]');
      const tagEl = card.querySelector('[data-cms-svc="needTag"]');
      const metricEl = card.querySelector('[data-cms-svc="impactMetric"]');
      const descEl = card.querySelector('[data-cms-svc="description"]');
      const badgeEl = card.querySelector('[data-cms-svc="featuredBadge"]');
      if (titleEl && ov.title) titleEl.textContent = ov.title;
      if (tagEl && ov.needTag) tagEl.textContent = ov.needTag;
      if (metricEl && ov.impactMetric) metricEl.textContent = ov.impactMetric;
      if (descEl && ov.description) descEl.textContent = ov.description;
      if (badgeEl) {
        if (ov.featured) badgeEl.classList.remove('hidden');
        else badgeEl.classList.add('hidden');
      }
    });
  }

  // 6. Portfolio Cases
  const casesGrid = document.getElementById('cms-portfolio-grid');
  if (casesGrid && Array.isArray(cfg.portfolioCases) && cfg.portfolioCases.length) {
    const visibleCases = cfg.portfolioCases.filter((c) => c.visible !== false);
    casesGrid.innerHTML = visibleCases
      .map(
        (c) => `
      <article class="studio-card p-6 transition duration-300 hover:-translate-y-1 hover:border-brand/60">
        <p class="font-display text-xl font-black text-spark">${escHtml(c.metric)}</p>
        <h3 class="mt-3 text-base font-bold text-white">${escHtml(c.title)}</h3>
        <p class="mt-1.5 text-xs text-ink-400">${escHtml(c.vertical)}</p>
      </article>`
      )
      .join('');
  }

  // 7. FAQs
  const faqList = document.getElementById('cms-faq-list');
  if (faqList && Array.isArray(cfg.customFaqs) && cfg.customFaqs.length) {
    faqList.innerHTML = cfg.customFaqs
      .map(
        (f) => `
      <details class="studio-card group p-0 [&_summary::-webkit-details-marker]:hidden">
        <summary class="flex cursor-pointer items-center justify-between gap-4 p-6 font-semibold text-white">
          ${escHtml(f.q)}
          <span class="grid size-8 shrink-0 place-items-center rounded-full bg-white/5 transition group-open:rotate-45 group-open:bg-brand">+</span>
        </summary>
        <p class="px-6 pb-6 leading-relaxed text-ink-300">${escHtml(f.a)}</p>
      </details>`
      )
      .join('');
  }
}
