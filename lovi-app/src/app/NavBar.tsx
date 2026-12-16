// Barra inferior flotante: Casa→Hoy, Tarjetas→Jugar, Corazón→Momentos, Campana→Avisos, Persona→Perfil.
// Cada pestaña recuerda su última ruta (Momentos conserva su historial); tocar la activa vuelve arriba.
import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { IconBell, IconCards, IconHeart, IconHome, IconUser } from '../components/Icons';
import { useNotices } from '../data/hooks';
import { setNavDir } from '../lib/viewport';

export const TABS = [
  { root: '/hoy', label: 'Hoy', Icon: IconHome },
  { root: '/jugar', label: 'Jugar', Icon: IconCards },
  { root: '/momentos', label: 'Momentos', Icon: IconHeart },
  { root: '/avisos', label: 'Avisos', Icon: IconBell },
  { root: '/perfil', label: 'Perfil', Icon: IconUser },
] as const;

const LAST_KEY = 'lovi-tab-last';
function readLast(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function tabIndexFor(pathname: string) {
  return TABS.findIndex((t) => pathname === t.root || pathname.startsWith(t.root + '/'));
}

export function NavBar() {
  const loc = useLocation();
  const navigate = useNavigate();
  const active = tabIndexFor(loc.pathname);
  const last = useRef<Record<string, string>>(readLast());
  const notices = useNotices();
  const unread = (notices.data ?? []).filter((n) => !n.readAt && !n.invalidAt).length;
  const bellRef = useRef<HTMLSpanElement>(null);
  const prevUnread = useRef(unread);

  useEffect(() => {
    if (active < 0) return;
    last.current[TABS[active].root] = loc.pathname + loc.search;
    sessionStorage.setItem(LAST_KEY, JSON.stringify(last.current));
  }, [active, loc.pathname, loc.search]);

  // La campana se balancea cuando llega un aviso nuevo.
  useEffect(() => {
    if (unread > prevUnread.current && bellRef.current) {
      bellRef.current.classList.remove('swing');
      void bellRef.current.offsetWidth;
      bellRef.current.classList.add('swing');
    }
    prevUnread.current = unread;
  }, [unread]);

  return (
    <nav className="navbar" aria-label="Secciones">
      <span className="indicator" style={{ transform: `translateX(${Math.max(0, active) * 100}%)`, opacity: active < 0 ? 0 : 1 }} aria-hidden="true" />
      {TABS.map((t, i) => {
        const isActive = i === active;
        const to = isActive ? t.root : last.current[t.root] ?? t.root;
        return (
          <Link
            key={t.root}
            to={to}
            aria-label={t.root === '/avisos' && unread ? `${t.label}, ${unread} sin leer` : t.label}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              setNavDir('tab');
              if (isActive) {
                e.preventDefault();
                if (loc.pathname !== t.root) navigate(t.root);
                else window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <span ref={t.root === '/avisos' ? bellRef : undefined} className="nav-icon">
              <t.Icon size={26} />
            </span>
            {t.root === '/avisos' && unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
