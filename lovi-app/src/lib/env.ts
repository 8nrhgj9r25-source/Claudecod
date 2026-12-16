const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const site = import.meta.env.VITE_SITE_URL as string | undefined;
const mode = import.meta.env.VITE_LOVI_MODE as string | undefined;

export const env = {
  supabaseUrl: url?.trim() || null,
  supabaseKey: key?.trim() || null,
  forceDemo: mode === 'demo',
};

/** Sin credenciales (o forzado) la app arranca en modo demo aislado y rotulado. */
export const isDemoMode = env.forceDemo || !env.supabaseUrl || !env.supabaseKey;

/** Ruta donde vive la app, sin barra final: '' en la raíz del dominio, '/Claudecod/lovi' en GitHub Pages. */
export const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

export function siteUrl(): string {
  if (site?.trim()) return site.trim().replace(/\/$/, '');
  if (typeof window !== 'undefined') return window.location.origin + basePath;
  return 'http://localhost:5173';
}
