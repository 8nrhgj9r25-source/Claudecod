// Perfil: nombre y avatar, datos de la relación, zona horaria, temas, widgets, avisos, privacidad,
// cerrar sesión y desvincular (con explicación y confirmación).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Avatar } from '../../components/Avatar';
import { AvatarPicker } from '../../components/AvatarPicker';
import {
  IconBell,
  IconCalendar,
  IconChevron,
  IconClose,
  IconEdit,
  IconHeart,
  IconLock,
  IconLogout,
  IconPin,
  IconSparkle,
  IconUnlink,
  IconUser,
  IconWidget,
} from '../../components/Icons';
import { Dialog, ErrorBox, Loading, PushLink, Switch, TopBar, toast, useBack } from '../../components/ui';
import { api, demoControls } from '../../data/api';
import { useArchive, useInvites, useSettings } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { WidgetId } from '../../data/types';
import { searchCities } from '../../geo/cities';
import { isValidTimezone, dayKey, longDate, timeHM, zonedToIso } from '../../lib/time';
import { drafts } from '../../lib/misc';
import worldNames from '../momentos/countryNames';
import { InvitePanel, JoinPanel, pendingInvite } from '../link/Link';

function MenuLink({ to, icon, title, hint }: { to: string; icon: React.ReactNode; title: string; hint?: string }) {
  return (
    <PushLink to={to} className="list-item menu-link">
      <span className="icon-bubble" aria-hidden="true">
        {icon}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 800 }}>{title}</span>
        {hint && <span className="tiny muted">{hint}</span>}
      </span>
      <IconChevron size={18} />
    </PushLink>
  );
}

function DemoSection() {
  const demo = demoControls();
  const { me } = useCtx();
  const [offline, setOffline] = useState(() => demo?.isOffline() ?? false);
  const [reset, setReset] = useState<null | 'pareja' | 'vacio'>(null);
  if (!demo) return null;
  const others = demo.demoPeople().filter((p) => p.id !== me.id && p.name !== 'Sin nombre');
  return (
    <section className="section" aria-labelledby="demo-h">
      <h2 id="demo-h" className="eyebrow" style={{ color: 'var(--brand)', margin: '0 0 8px' }}>
        Modo demo
      </h2>
      <div className="list">
        {others.map((p) => (
          <button key={p.id} type="button" className="list-item" onClick={() => void demo.signInAs(p.id)}>
            <span className="icon-bubble" aria-hidden="true">
              <IconUser size={18} />
            </span>
            <span style={{ flex: 1, fontWeight: 800 }}>Cambiar a {p.name} en esta pestaña</span>
          </button>
        ))}
        <div className="list-item">
          <span style={{ flex: 1 }}>
            <strong style={{ display: 'block' }}>Simular sin conexión</strong>
            <span className="tiny muted">Solo en esta pestaña. Para probar borradores y «Reintentar».</span>
          </span>
          <Switch
            checked={offline}
            label="Simular sin conexión"
            onChange={(v) => {
              demo.setOffline(v);
              setOffline(v);
            }}
          />
        </div>
        <button type="button" className="list-item" onClick={() => setReset('pareja')}>
          <span style={{ flex: 1, fontWeight: 800 }}>Reiniciar la demo con Mar y Leo</span>
        </button>
        <button type="button" className="list-item" onClick={() => setReset('vacio')}>
          <span style={{ flex: 1, fontWeight: 800 }}>Empezar la demo desde cero</span>
        </button>
      </div>
      <Dialog
        open={!!reset}
        title="¿Reiniciar la demo?"
        confirmLabel="Reiniciar"
        danger
        onConfirm={() => {
          const k = reset!;
          setReset(null);
          drafts.clearAll();
          void demo.resetDemo(k);
        }}
        onCancel={() => setReset(null)}
      >
        <p style={{ margin: 0 }}>Se borran todos los datos ficticios de este navegador. Las otras pestañas tendrán que volver a entrar.</p>
      </Dialog>
    </section>
  );
}

export default function Perfil() {
  const { me, partner, space } = useCtx();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState<null | 'logout' | 'unlink'>(null);

  const logout = useMutation({
    mutationFn: () => api().signOut(),
    onSuccess: () => {
      drafts.clearAll();
      qc.clear();
      navigate('/bienvenida', { replace: true });
    },
  });

  const unlink = useMutation({
    mutationFn: () => api().unlink(),
    onSuccess: async () => {
      setConfirm(null);
      drafts.clearAll();
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'ctx' });
      await qc.invalidateQueries({ queryKey: ['ctx'] });
      toast('Espacio cerrado. Tus aportaciones quedan en tu archivo.');
      navigate('/hoy', { replace: true });
    },
  });

  return (
    <main className="screen perfil">
      <div className="glow" />
      <h1 className="h1" style={{ minHeight: 48, display: 'flex', alignItems: 'center' }}>
        Perfil
      </h1>
      <PushLink to="/perfil/editar" className="card profile-card">
        <Avatar profile={me} size={64} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <strong className="profile-name">{me.displayName}</strong>
          <span className="tiny muted">Editar nombre y avatar</span>
        </span>
        <IconEdit size={20} />
      </PushLink>

      <section className="section" aria-labelledby="pf-partner">
        <h2 id="pf-partner" className="eyebrow muted" style={{ margin: '0 0 8px' }}>
          Tu pareja
        </h2>
        {partner ? (
          <div className="card row" style={{ gap: 12 }}>
            <Avatar profile={partner} size={48} />
            <span style={{ flex: 1 }}>
              <strong style={{ display: 'block' }}>{partner.displayName}</strong>
              <span className="tiny muted">Compartís espacio desde el {longDate(dayKey(space.createdAt, space.timezone))}</span>
            </span>
            <IconHeart size={20} filled />
          </div>
        ) : (
          <div className="list">
            <MenuLink to="/perfil/invitar" icon={<IconHeart size={18} />} title="Invitar a mi pareja" hint="Con un enlace o un código de 8 cifras" />
            <MenuLink to="/perfil/unirme" icon={<IconUser size={18} />} title="Tengo un código" hint="Unirme al espacio de mi pareja" />
          </div>
        )}
      </section>

      <section className="section" aria-label="Ajustes">
        <div className="list">
          <MenuLink to="/perfil/relacion" icon={<IconCalendar size={18} />} title="Vuestra relación" hint="Fecha de inicio, próximo encuentro y zona horaria" />
          <MenuLink to="/perfil/temas" icon={<IconSparkle size={18} />} title="Temas de preguntas" hint="Los sensibles necesitan el sí de los dos" />
          <MenuLink to="/perfil/widgets" icon={<IconWidget size={18} />} title="Widgets de Hoy" />
          <MenuLink to="/perfil/avisos" icon={<IconBell size={18} />} title="Avisos" />
          <MenuLink to="/perfil/privacidad" icon={<IconLock size={18} />} title="Privacidad y datos" hint="Ciudad, invitaciones y tu archivo" />
        </div>
      </section>

      <section className="section" aria-label="Sesión">
        <div className="list">
          <button type="button" className="list-item" onClick={() => setConfirm('logout')}>
            <span className="icon-bubble" aria-hidden="true">
              <IconLogout size={18} />
            </span>
            <span style={{ flex: 1, fontWeight: 800 }}>Cerrar sesión</span>
          </button>
          {partner && (
            <button type="button" className="list-item danger-text" onClick={() => setConfirm('unlink')}>
              <span className="icon-bubble" aria-hidden="true">
                <IconUnlink size={18} />
              </span>
              <span style={{ flex: 1, fontWeight: 800 }}>Desvincular</span>
            </button>
          )}
        </div>
      </section>

      <DemoSection />

      <p className="tiny muted center" style={{ marginTop: 24 }}>
        lovi · hecho para dos
      </p>

      <Dialog
        open={confirm === 'logout'}
        title="¿Cerrar sesión?"
        confirmLabel="Cerrar sesión"
        busy={logout.isPending}
        onConfirm={() => logout.mutate()}
        onCancel={() => setConfirm(null)}
      >
        <p style={{ margin: 0 }}>Tus datos siguen guardados. Para volver, entra con tu correo.</p>
      </Dialog>

      <Dialog
        open={confirm === 'unlink'}
        title={`¿Desvincularte de ${partner?.displayName ?? 'tu pareja'}?`}
        confirmLabel={unlink.isPending ? 'Desvinculando…' : 'Desvincular'}
        danger
        busy={unlink.isPending}
        onConfirm={() => unlink.mutate()}
        onCancel={() => setConfirm(null)}
      >
        <ul className="dialog-list">
          <li>Se cierra vuestro espacio compartido y ninguno de los dos podrá volver a verlo.</li>
          <li>Cada uno conserva sus propias aportaciones en su archivo personal.</li>
          <li>Se anulan las invitaciones y dejáis de recibir actualizaciones del otro.</li>
          <li>Si os volvéis a vincular, empezaréis un espacio nuevo y vacío.</li>
        </ul>
        {unlink.isError && <ErrorBox error={unlink.error} compact />}
      </Dialog>
    </main>
  );
}

// ───────── Editar nombre y avatar ─────────
export function EditProfile() {
  const { me } = useCtx();
  const qc = useQueryClient();
  const back = useBack('/perfil');
  const [name, setName] = useState(me.displayName);
  const [seed, setSeed] = useState(me.avatarSeed);
  const [usePhoto, setUsePhoto] = useState(!!me.avatarPath);
  const save = useMutation({
    mutationFn: () => api().updateProfile({ displayName: name.trim(), avatarSeed: seed, avatarPath: usePhoto ? me.avatarPath : null }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['ctx'] });
      toast('Perfil actualizado', 'ok');
      back();
    },
  });
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar
        back="/perfil"
        title="Tu perfil"
        right={
          <button type="button" className="btn btn-primary btn-small" disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}>
            Guardar
          </button>
        }
      />
      <AvatarPicker me={me} seed={seed} onSeed={setSeed} usePhoto={usePhoto} onUsePhoto={setUsePhoto} size={150} />
      <label className="field" style={{ marginTop: 16 }}>
        <span>Nombre</span>
        <input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
      </label>
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate()} />}
    </main>
  );
}

// ───────── Datos de la relación ─────────
const FALLBACK_TZ = ['Europe/Madrid', 'Atlantic/Canary', 'Europe/Lisbon', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/Mexico_City', 'America/Bogota', 'America/Buenos_Aires', 'America/Santiago', 'America/Lima', 'America/New_York', 'UTC'];

export function Relationship() {
  const { space, tz } = useCtx();
  const qc = useQueryClient();
  const back = useBack('/perfil');
  const zones = useMemo(() => {
    const all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? FALLBACK_TZ;
    return all.includes(space.timezone) ? all : [space.timezone, ...all];
  }, [space.timezone]);
  const [start, setStart] = useState(space.relationshipStart ?? '');
  const [meetDate, setMeetDate] = useState(space.nextMeetingAt ? dayKey(space.nextMeetingAt, tz) : '');
  const [meetTime, setMeetTime] = useState(space.nextMeetingAt ? timeHM(space.nextMeetingAt, tz) : '');
  const [zone, setZone] = useState(space.timezone);

  const save = useMutation({
    mutationFn: () => {
      if (!isValidTimezone(zone)) throw new Error('invalid_timezone');
      return api().updateSpace({
        timezone: zone,
        relationshipStart: start || null,
        nextMeetingAt: meetDate ? zonedToIso(meetDate, meetTime || '00:00', zone) : null,
      });
    },
    onSuccess: async () => {
      await Promise.all(['ctx', 'stats', 'daily', 'moods'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      toast('Guardado', 'ok');
      back();
    },
  });

  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/perfil" title="Vuestra relación" />
      <form
        className="stack"
        style={{ gap: 16 }}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <label className="field">
          <span>¿Desde cuándo estáis juntos?</span>
          <input className="input" type="date" value={start} max={dayKey(new Date(), tz)} onChange={(e) => setStart(e.target.value)} />
        </label>
        <div className="field">
          <span>Próximo encuentro</span>
          <div className="row" style={{ gap: 10 }}>
            <input className="input" type="date" aria-label="Fecha del próximo encuentro" value={meetDate} onChange={(e) => setMeetDate(e.target.value)} style={{ flex: 1.3 }} />
            <input className="input" type="time" aria-label="Hora del próximo encuentro" value={meetTime} onChange={(e) => setMeetTime(e.target.value)} style={{ flex: 1 }} />
          </div>
          {meetDate && (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => {
                setMeetDate('');
                setMeetTime('');
              }}
            >
              <IconClose size={14} /> Quitar fecha
            </button>
          )}
        </div>
        <label className="field">
          <span>Zona horaria del espacio</span>
          <select className="select" value={zone} onChange={(e) => setZone(e.target.value)}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <span className="tiny muted">Marca cuándo empieza cada día para los dos: el estado de hoy y las propuestas diarias.</span>
        </label>
        <p className="tiny muted" style={{ margin: 0 }}>
          Lo veis y podéis cambiarlo los dos.
        </p>
        {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate()} />}
        <button className="btn btn-primary btn-block" disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </button>
      </form>
    </main>
  );
}

// ───────── Widgets ─────────
const WIDGETS: { id: WidgetId; name: string; hint: string }[] = [
  { id: 'tiempo', name: 'Tiempo juntos', hint: 'Días desde que empezasteis' },
  { id: 'encuentro', name: 'Hasta que nos veamos', hint: 'Cuenta atrás al próximo encuentro' },
  { id: 'nota', name: 'Nota destacada', hint: 'La nota que elijáis destacar' },
  { id: 'distancia', name: 'Distancia', hint: 'Solo si los dos compartís ciudad' },
];

export function WidgetsSettings() {
  const settings = useSettings();
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (w: WidgetId[]) => api().setWidgets(w),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
  const list = save.isPending && save.variables ? save.variables : settings.data?.widgets ?? [];
  const move = (id: WidgetId, d: -1 | 1) => {
    const i = list.indexOf(id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= list.length) return;
    const n = [...list];
    [n[i], n[j]] = [n[j], n[i]];
    save.mutate(n);
  };
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/perfil" title="Widgets de Hoy" />
      <p className="small muted" style={{ margin: '4px 0 14px' }}>
        Elige qué ves en Hoy y en qué orden. Solo cambia tu vista.
      </p>
      {settings.isLoading ? (
        <Loading />
      ) : settings.isError ? (
        <ErrorBox error={settings.error} onRetry={() => settings.refetch()} />
      ) : (
        <div className="list">
          {[...list.map((id) => WIDGETS.find((w) => w.id === id)!), ...WIDGETS.filter((w) => !list.includes(w.id))].map((w) => {
            const on = list.includes(w.id);
            const i = list.indexOf(w.id);
            return (
              <div key={w.id} className="list-item">
                <span style={{ flex: 1 }}>
                  <strong style={{ display: 'block' }}>{w.name}</strong>
                  <span className="tiny muted">{w.hint}</span>
                </span>
                {on && (
                  <span className="row" style={{ gap: 2 }}>
                    <button type="button" className="circle-btn small" aria-label={`Subir ${w.name}`} disabled={i === 0 || save.isPending} onClick={() => move(w.id, -1)}>
                      ↑
                    </button>
                    <button type="button" className="circle-btn small" aria-label={`Bajar ${w.name}`} disabled={i === list.length - 1 || save.isPending} onClick={() => move(w.id, 1)}>
                      ↓
                    </button>
                  </span>
                )}
                <Switch
                  checked={on}
                  label={`${w.name}: ${on ? 'visible' : 'oculto'}`}
                  disabled={save.isPending}
                  onChange={(v) => save.mutate(v ? [...list, w.id] : list.filter((x) => x !== w.id))}
                />
              </div>
            );
          })}
        </div>
      )}
      {save.isError && <ErrorBox error={save.error} compact />}
    </main>
  );
}

// ───────── Avisos ─────────
export function NoticeSettings() {
  const [vibrate, setVibrate] = useState(() => localStorage.getItem('lovi-vibrate') !== 'off');
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/perfil" title="Avisos" />
      <div className="card" style={{ marginTop: 4 }}>
        <p style={{ margin: 0, fontWeight: 800 }}>Solo dentro de la app</p>
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          lovi no envía notificaciones al móvil ni recordatorios insistentes. Los gestos, alertas, notas, recuerdos y respuestas de tu pareja aparecen en Avisos con un punto
          de «sin leer», y la campana de la barra inferior muestra cuántos hay.
        </p>
      </div>
      <div className="list" style={{ marginTop: 14 }}>
        <div className="list-item">
          <span style={{ flex: 1 }}>
            <strong style={{ display: 'block' }}>Vibración al tocar el medidor</strong>
            <span className="tiny muted">En los móviles que lo permiten. Solo en este dispositivo.</span>
          </span>
          <Switch
            checked={vibrate}
            label="Vibración"
            onChange={(v) => {
              localStorage.setItem('lovi-vibrate', v ? 'on' : 'off');
              setVibrate(v);
            }}
          />
        </div>
      </div>
    </main>
  );
}

// ───────── Privacidad y datos ─────────
export function Privacy() {
  const { partner } = useCtx();
  const settings = useSettings();
  const invites = useInvites();
  const archive = useArchive();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const results = useMemo(() => searchCities(q, 6), [q]);
  const setCity = useMutation({
    mutationFn: (v: { c: { name: string; country: string | null; lat: number; lon: number } | null; share: boolean }) => api().setCity(v.c, v.share),
    onSuccess: async () => {
      setQ('');
      await Promise.all(['settings', 'distance'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api().revokeInvite(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invites'] }),
  });
  const s = settings.data;
  const current = s?.cityName && s.cityLat != null && s.cityLon != null ? { name: s.cityName, country: s.cityCountry, lat: s.cityLat, lon: s.cityLon } : null;

  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/perfil" title="Privacidad y datos" />

      <section className="section" style={{ marginTop: 4 }} aria-labelledby="pv-city">
        <h2 id="pv-city" className="h2" style={{ fontSize: 17 }}>
          Ciudad y distancia
        </h2>
        <p className="small muted" style={{ margin: '4px 0 10px' }}>
          Si los dos compartís vuestra ciudad, veréis la distancia aproximada en Hoy. Nunca se comparte tu ciudad ni tu ubicación: solo los kilómetros redondeados. lovi
          no usa el GPS.
        </p>
        {settings.isLoading ? (
          <Loading />
        ) : settings.isError ? (
          <ErrorBox error={settings.error} onRetry={() => settings.refetch()} />
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {current ? (
              <div className="place-chosen">
                <IconPin size={18} />
                <span style={{ flex: 1, fontWeight: 800 }}>
                  {current.name}
                  {current.country ? `, ${worldNames[current.country] ?? current.country}` : ''}
                </span>
                <button type="button" className="circle-btn" aria-label="Quitar ciudad" disabled={setCity.isPending} onClick={() => setCity.mutate({ c: null, share: false })}>
                  <IconClose size={18} />
                </button>
              </div>
            ) : (
              <>
                <div className="search">
                  <IconPin size={18} />
                  <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tu ciudad" aria-label="Buscar tu ciudad" autoComplete="off" />
                </div>
                {results.length > 0 && (
                  <div className="list suggestions" role="listbox" aria-label="Ciudades">
                    {results.map((c) => (
                      <button
                        key={c.name + c.cc + c.lat}
                        type="button"
                        role="option"
                        aria-selected="false"
                        className="list-item"
                        onClick={() => setCity.mutate({ c: { name: c.name, country: c.cc, lat: c.lat, lon: c.lon }, share: true })}
                      >
                        <span style={{ flex: 1 }}>
                          <strong>{c.name}</strong> <span className="tiny muted">{worldNames[c.cc] ?? c.cc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            <div className="list-item">
              <span style={{ flex: 1 }}>
                <strong style={{ display: 'block' }}>Usar mi ciudad para la distancia</strong>
                <span className="tiny muted">{partner ? `${partner.displayName} solo verá los km aproximados.` : 'Cuando tengas pareja vinculada.'}</span>
              </span>
              <Switch checked={!!s?.shareCity && !!current} disabled={!current || setCity.isPending} label="Compartir distancia" onChange={(v) => setCity.mutate({ c: current, share: v })} />
            </div>
            {setCity.isError && <ErrorBox error={setCity.error} compact />}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="pv-inv">
        <h2 id="pv-inv" className="h2" style={{ fontSize: 17 }}>
          Invitaciones activas
        </h2>
        {invites.isLoading ? (
          <Loading />
        ) : invites.isError ? (
          <ErrorBox error={invites.error} onRetry={() => invites.refetch()} />
        ) : (invites.data ?? []).length === 0 ? (
          <p className="small muted">No tienes invitaciones activas.</p>
        ) : (
          <div className="list">
            {invites.data!.map((i) => (
              <div key={i.inviteId} className="list-item">
                <span style={{ flex: 1 }}>
                  <strong style={{ display: 'block' }}>Invitación pendiente</strong>
                  <span className="tiny muted">El enlace caduca a las {timeHM(i.linkExpiresAt, Intl.DateTimeFormat().resolvedOptions().timeZone)} del {longDate(dayKey(i.linkExpiresAt, Intl.DateTimeFormat().resolvedOptions().timeZone))}</span>
                </span>
                <button type="button" className="btn btn-soft btn-small" disabled={revoke.isPending} onClick={() => revoke.mutate(i.inviteId)}>
                  Anular
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="pv-arch">
        <h2 id="pv-arch" className="h2" style={{ fontSize: 17 }}>
          Tu archivo
        </h2>
        <p className="small muted" style={{ margin: '4px 0 10px' }}>
          Al desvincularte o al unirte a otro espacio, tus aportaciones anteriores quedan aquí, solo para ti.
        </p>
        {archive.isLoading ? (
          <Loading />
        ) : archive.isError ? (
          <ErrorBox error={archive.error} onRetry={() => archive.refetch()} />
        ) : (archive.data ?? []).length === 0 ? (
          <p className="small muted">Tu archivo está vacío.</p>
        ) : (
          <div className="list">
            {archive.data!.map((a) => (
              <div key={a.spaceId} className="list-item">
                <span style={{ flex: 1 }}>
                  <strong style={{ display: 'block' }}>Espacio cerrado el {longDate(dayKey(a.closedAt, Intl.DateTimeFormat().resolvedOptions().timeZone))}</strong>
                  <span className="tiny muted">
                    {a.moods} estados · {a.notes} notas · {a.memories} recuerdos · {a.answers} respuestas
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="pv-files">
        <h2 id="pv-files" className="h2" style={{ fontSize: 17 }}>
          Fotos y dibujos
        </h2>
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          Se guardan en almacenamiento privado. Solo los ve tu pareja, mediante enlaces temporales que caducan. Antes de subir una foto le quitamos la ubicación y los
          datos ocultos.
        </p>
      </section>
    </main>
  );
}

// ───────── Invitar y unirse desde Perfil ─────────
export function InviteScreen() {
  const back = useBack('/perfil');
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/perfil" title="Invitar a mi pareja" />
      <InvitePanel onContinue={back} />
    </main>
  );
}

export function JoinScreen() {
  const navigate = useNavigate();
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/perfil" title="Unirme a mi pareja" />
      <JoinPanel token={pendingInvite.get()} onDone={() => navigate('/hoy', { replace: true })} />
    </main>
  );
}
