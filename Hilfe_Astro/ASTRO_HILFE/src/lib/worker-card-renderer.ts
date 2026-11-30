import {
  getCategoryPalette,
  getWorkerColorVariant,
  type CategoryPalette,
  type ColorVariant,
} from './category-palette';

export interface UnifiedWorkerProfile {
  id: string;
  servicioId?: number | string;
  nombre: string;
  profesion: string;
  categoriaId: number;
  categoriaNombre: string;
  descripcion: string;
  experiencia: string;
  experienciaAnios: number;
  calificacion: number;
  totalResenas: number;
  ubicacion: string;
  precio: number;
  disponibleHoy: boolean;
  verificado: boolean;
  avatarUrl: string | null;
  profileHref: string;
  palette: CategoryPalette;
  variant: ColorVariant;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] ?? ch;
  });
}

export function parseExperienceYears(exp: string | null | undefined): number {
  const txt = String(exp ?? '');
  const nums = txt.match(/\d+/g);
  if (!nums || nums.length === 0) return 0;
  return Math.max(...nums.map(Number).filter(Number.isFinite));
}

export interface ApiServiceRow {
  Id_Servicio: number;
  Id_Trabajador: number;
  Id_Categoria: number;
  Nombre_Categoria?: string;
  Nombre_Trabajador?: string;
  Titulo?: string;
  Descripcion?: string | null;
  Precio?: number | string;
  Ubicacion?: string | null;
  Calificacion_Promedio?: number | string;
  Total_Resenas?: number | string;
}

export interface ApiWorkerRow {
  Id_Usuario: number;
  Nombre?: string;
  Ubicacion?: string | null;
  Foto_Perfil?: string | null;
  Verificado?: number | boolean;
  Experiencia?: string | null;
  Descripcion_Profesional?: string | null;
  Categoria?: string | null;
}

export interface ApiAvailabilityRow {
  Id_Servicio: number;
  Dia_Semana?: string;
}

export function normalizeRealWorker(params: {
  service: ApiServiceRow;
  worker?: ApiWorkerRow;
  disponibleHoy: boolean;
  apiBase: string;
}): UnifiedWorkerProfile {
  const { service, worker, disponibleHoy, apiBase } = params;
  const nombre = service.Nombre_Trabajador || worker?.Nombre || 'Profesional';
  const catName = service.Nombre_Categoria || worker?.Categoria || 'Servicios';
  const catId = Number(service.Id_Categoria) || 1;
  const { palette, variant } = getWorkerColorVariant({
    workerId: service.Id_Trabajador,
    workerName: nombre,
    categoryName: catName,
    categoryId: catId,
  });

  const avatarUrl =
    worker && worker.Foto_Perfil
      ? `${apiBase}/usuarios/${encodeURIComponent(service.Id_Trabajador)}/foto-perfil?v=${encodeURIComponent(worker.Foto_Perfil)}`
      : null;

  const experienciaTexto = worker?.Experiencia?.trim() || 'Experiencia verificada';
  const descripcionTexto =
    service.Descripcion?.trim() ||
    worker?.Descripcion_Profesional?.trim() ||
    `Especialista en ${(service.Titulo || catName).toLowerCase()} disponible para atención personalizada.`;

  return {
    id: String(service.Id_Trabajador),
    servicioId: service.Id_Servicio,
    nombre,
    profesion: service.Titulo || catName,
    categoriaId: catId,
    categoriaNombre: catName,
    descripcion: descripcionTexto,
    experiencia: experienciaTexto,
    experienciaAnios: parseExperienceYears(experienciaTexto),
    calificacion: Number(service.Calificacion_Promedio) || 0,
    totalResenas: Number(service.Total_Resenas) || 0,
    ubicacion: service.Ubicacion || worker?.Ubicacion || 'Colombia',
    precio: Number(service.Precio) || 0,
    disponibleHoy,
    verificado: Boolean(worker && (worker.Verificado === true || Number(worker.Verificado) === 1)),
    avatarUrl,
    profileHref: `/trabajador/perfil/?id=${encodeURIComponent(service.Id_Trabajador)}&servicioId=${encodeURIComponent(service.Id_Servicio)}`,
    palette,
    variant,
  };
}

/** Construye el elemento DOM de una tarjeta `.pro-card` con su identidad cromática exacta */
export function createWorkerCardElement(
  profile: UnifiedWorkerProfile,
  animIndex = 0
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'pro-card';
  card.dataset.cardStyle = String(profile.variant.index % 3);
  card.dataset.categoryId = String(profile.categoriaId);
  card.dataset.rating = String(profile.calificacion);
  card.dataset.price = String(profile.precio);
  card.dataset.experience = String(profile.experienciaAnios);
  card.dataset.available = profile.disponibleHoy ? 'true' : 'false';
  card.dataset.tone = profile.variant.name;

  card.style.setProperty('--cat-primary', profile.palette.primary);
  card.style.setProperty('--cat-primary-deep', profile.palette.primaryDeep);
  card.style.setProperty('--cat-primary-light', profile.palette.primaryLight);
  card.style.setProperty('--cat-primary-rgb', profile.palette.primaryRgb);
  card.style.setProperty('--worker-accent', profile.variant.accent);
  card.style.setProperty('--worker-accent-deep', profile.variant.accentDeep);
  card.style.setProperty('--worker-accent-light', profile.variant.accentLight);
  card.style.setProperty('--worker-accent-rgb', profile.variant.rgb);
  card.style.setProperty('--worker-gradient-end', profile.variant.gradientEnd);
  card.style.setProperty('--worker-halo-pos', profile.variant.haloPosition);
  card.style.setProperty('--worker-angle', `${profile.variant.gradientAngle}deg`);
  card.style.animationDelay = `${((animIndex % 8) * 0.055).toFixed(3)}s`;

  const inicial = profile.nombre.trim().charAt(0).toUpperCase() || 'P';
  const ratingText = profile.totalResenas > 0 ? profile.calificacion.toFixed(1) : 'Nuevo';
  const reviewsText =
    profile.totalResenas > 0 ? `(${profile.totalResenas})` : 'Sin reseñas aún';
  const precioFmt = `$${Math.round(profile.precio).toLocaleString('es-CO')}`;

  card.innerHTML = `
    <div>
      <div class="pro-card-head">
        <div class="pro-card-identity">
          <div class="pro-avatar-wrap">
            <div class="pro-avatar-inner">
              <span class="pro-avatar-initial">${escapeHtml(inicial)}</span>
              <img class="pro-avatar-img" alt="Foto de ${escapeHtml(profile.nombre)}" loading="lazy" decoding="async" hidden />
            </div>
            <span class="pro-availability-dot ${profile.disponibleHoy ? '' : 'is-offline'}" title="${profile.disponibleHoy ? 'Disponible hoy' : 'Consultar agenda'}"></span>
          </div>
          <div class="pro-card-title-group">
            <h3 class="pro-card-name">${escapeHtml(profile.nombre)}</h3>
            <p class="pro-card-profession">${escapeHtml(profile.profesion)}</p>
          </div>
        </div>
        <div class="pro-card-badges">
          ${
            profile.verificado
              ? `<span class="pro-badge-verified" title="Identidad verificada en Hilf'e">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                  Verificado
                </span>`
              : `<span class="pro-badge-unverified">En verificación</span>`
          }
        </div>
      </div>

      <div class="pro-card-body">
        <div class="pro-card-pills">
          <span class="pro-pill-category">
            <span class="pro-pill-category-dot" aria-hidden="true"></span>
            ${escapeHtml(profile.categoriaNombre)}
          </span>
          <span class="pro-pill-tone" title="Variación cromática asignada">${escapeHtml(profile.variant.name)}</span>
        </div>

        <p class="pro-card-desc">${escapeHtml(profile.descripcion)}</p>

        <div class="pro-card-metrics">
          <span class="pro-metric-rating">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            ${escapeHtml(ratingText)}
            <small>${escapeHtml(reviewsText)}</small>
          </span>
          <span class="pro-metric-exp">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
            ${escapeHtml(profile.experiencia)}
          </span>
        </div>

        <div class="pro-card-meta-row">
          <span class="pro-meta-item">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${escapeHtml(profile.ubicacion)}</span>
          </span>
          <span class="pro-meta-status ${profile.disponibleHoy ? '' : 'is-scheduled'}">
            ${profile.disponibleHoy ? 'Disponible hoy' : 'Ver agenda'}
          </span>
        </div>
      </div>
    </div>

    <div class="pro-card-footer">
      <div class="pro-price">
        <span class="pro-price-label">Tarifa base</span>
        <strong class="pro-price-value">${escapeHtml(precioFmt)}</strong>
      </div>
      <a href="${escapeHtml(profile.profileHref)}" class="pro-card-cta">
        Ver perfil
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
      </a>
    </div>
  `;

  if (profile.avatarUrl) {
    const img = card.querySelector<HTMLImageElement>('.pro-avatar-img');
    const initialEl = card.querySelector<HTMLElement>('.pro-avatar-initial');
    if (img && initialEl) {
      img.addEventListener(
        'load',
        () => {
          img.hidden = false;
          initialEl.style.display = 'none';
        },
        { once: true }
      );
      img.addEventListener(
        'error',
        () => {
          img.hidden = true;
          initialEl.style.display = '';
        },
        { once: true }
      );
      img.src = profile.avatarUrl;
    }
  }

  return card;
}
