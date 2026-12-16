// Recuerdos y días especiales: crear, ver, editar y borrar (solo quien lo creó edita o borra).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Avatar } from '../../components/Avatar';
import { IconCalendar, IconCamera, IconClock, IconClose, IconEdit, IconImage, IconMap, IconPin, IconStar, IconTrash } from '../../components/Icons';
import { Dialog, ErrorBox, Loading, PushLink, Segmented, Sheet, TopBar, toast, useBack, useLeaveGuard } from '../../components/ui';
import { api } from '../../data/api';
import { useFileUrl, useMemories } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { Memory, Place } from '../../data/types';
import { searchCities } from '../../geo/cities';
import { errorCode, errorMessage } from '../../lib/errors';
import { sanitizeImage } from '../../lib/images';
import { uuid } from '../../lib/misc';
import { longDate } from '../../lib/time';
import worldNames from './countryNames';
import { WorldMap } from './WorldMap';

function placeLabel(p: Place) {
  const country = p.countryCode ? worldNames[p.countryCode] : null;
  return country && country !== p.name ? `${p.name}, ${country}` : p.name;
}

function PlacePicker({ value, onChange }: { value: Place | null; onChange: (p: Place | null) => void }) {
  const [q, setQ] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [picked, setPicked] = useState<Place | null>(null);
  const results = useMemo(() => searchCities(q), [q]);

  if (value) {
    return (
      <div className="place-chosen">
        <IconPin size={18} />
        <input
          className="input"
          value={value.name}
          maxLength={120}
          aria-label="Nombre del lugar"
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
        <button type="button" className="circle-btn" aria-label="Quitar lugar" onClick={() => onChange(null)}>
          <IconClose size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="search">
        <IconPin size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar ciudad" aria-label="Buscar ciudad" autoComplete="off" />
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
              onClick={() => {
                onChange({ name: c.name, countryCode: c.cc, lat: c.lat, lon: c.lon });
                setQ('');
              }}
            >
              <span style={{ flex: 1 }}>
                <strong>{c.name}</strong> <span className="tiny muted">{worldNames[c.cc] ?? c.cc}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="btn btn-soft btn-small" style={{ alignSelf: 'flex-start' }} onClick={() => setMapOpen(true)}>
        <IconMap size={16} /> Elegir en el mapa
      </button>
      <p className="tiny muted" style={{ margin: 0 }}>
        Tú eliges el lugar: lovi no usa la ubicación de tu móvil.
      </p>
      <Sheet open={mapOpen} onClose={() => setMapOpen(false)} title="Toca el lugar en el mapa">
        <WorldMap
          label="Mapa para elegir un lugar"
          selected={picked?.lat != null && picked.lon != null ? { lat: picked.lat, lon: picked.lon } : null}
          onPick={(p) =>
            setPicked({ name: p.country ? worldNames[p.country] ?? 'Lugar del mapa' : 'Lugar del mapa', countryCode: p.country, lat: p.lat, lon: p.lon })
          }
        />
        <p className="small muted" style={{ margin: '8px 0' }}>
          {picked ? `Elegido: ${picked.name}. Podrás cambiar el nombre después.` : 'Arrastra o pellizca para acercar; toca para marcar.'}
        </p>
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={!picked}
          onClick={() => {
            onChange(picked);
            setMapOpen(false);
          }}
        >
          Usar este lugar
        </button>
      </Sheet>
    </div>
  );
}

export function MemoryEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { me, space, today } = useCtx();
  const memories = useMemories();
  const existing = id ? memories.data?.find((m) => m.id === id) : undefined;
  if (id && memories.isLoading) {
    return (
      <main className="screen full">
        <TopBar back="/momentos" />
        <Loading />
      </main>
    );
  }
  if (id && (!existing || existing.authorId !== me.id)) {
    return (
      <main className="screen full">
        <TopBar back="/momentos" />
        <div className="empty">
          <h3>No puedes editar este recuerdo</h3>
          <p>Solo quien lo guardó puede cambiarlo, o ya no existe.</p>
        </div>
      </main>
    );
  }
  return <MemoryForm key={existing?.id ?? 'nuevo'} existing={existing} kindParam={params.get('tipo') === 'especial' ? 'especial' : 'recuerdo'} spaceId={space.id} today={today} />;
}

function MemoryForm({ existing, kindParam, spaceId, today }: { existing?: Memory; kindParam: 'recuerdo' | 'especial'; spaceId: string; today: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const back = useBack('/momentos');
  const [memId] = useState(() => existing?.id ?? uuid());
  const [kind, setKind] = useState<Memory['kind']>(existing?.kind ?? kindParam);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [date, setDate] = useState(existing?.happenedOn ?? today);
  const [time, setTime] = useState(existing?.happenedTime ?? '');
  const [place, setPlace] = useState<Place | null>(existing?.place ?? null);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [uploadedPath, setUploadedPath] = useState<string | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const currentPhoto = useFileUrl(!removePhoto && !photo ? existing?.photoPath : null);

  const dirty =
    !!photo ||
    removePhoto ||
    title !== (existing?.title ?? '') ||
    body !== (existing?.body ?? '') ||
    date !== (existing?.happenedOn ?? today) ||
    time !== (existing?.happenedTime ?? '') ||
    JSON.stringify(place) !== JSON.stringify(existing?.place ?? null) ||
    kind !== (existing?.kind ?? kindParam);

  const save = useMutation({
    mutationFn: async () => {
      let photoPath = removePhoto ? null : existing?.photoPath ?? null;
      if (photo) {
        // Si un intento anterior ya subió la foto, no se vuelve a subir al reintentar.
        photoPath = uploadedPath ?? (await api().uploadMemoryPhoto({ id: memId, spaceId }, photo.blob));
        setUploadedPath(photoPath);
      }
      return api().saveMemory(
        {
          id: memId,
          kind,
          title: title.trim(),
          body: body.trim(),
          happenedOn: date,
          happenedTime: time || null,
          photoPath,
          place: place && place.name.trim() ? { ...place, name: place.name.trim() } : null,
        },
        !existing,
      );
    },
    onSuccess: async (m) => {
      guard.allowLeave();
      await Promise.all(['memories', 'stats', 'notices'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      toast(existing ? 'Cambios guardados' : kind === 'especial' ? 'Día especial guardado' : 'Recuerdo guardado', 'ok');
      if (existing) back();
      else navigate(`/momentos/recuerdo/${m.id}`, { replace: true });
    },
  });

  const guard = useLeaveGuard(dirty && !save.isSuccess, {
    title: '¿Descartar los cambios?',
    body: 'Lo que has escrito en este recuerdo no se guardará.',
    confirm: 'Descartar',
    cancel: 'Seguir editando',
  });

  const onPhoto = async (file?: File) => {
    if (!file) return;
    try {
      const blob = await sanitizeImage(file, { maxSide: 1600 });
      if (photo) URL.revokeObjectURL(photo.url);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setUploadedPath(null);
      setRemovePhoto(false);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const shownPhoto = photo?.url ?? currentPhoto.data ?? null;

  return (
    <main className="screen full memory-editor">
      <div className="glow" />
      <TopBar
        back="/momentos"
        title={existing ? 'Editar' : kind === 'especial' ? 'Día especial' : 'Recuerdo'}
        right={
          <button type="button" className="btn btn-primary btn-small" disabled={!title.trim() || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Guardando…' : 'Guardar'}
          </button>
        }
      />
      <form
        className="stack"
        style={{ gap: 14 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) save.mutate();
        }}
      >
        <Segmented
          label="Tipo"
          value={kind}
          options={[
            { id: 'recuerdo', label: 'Recuerdo' },
            { id: 'especial', label: 'Día especial' },
          ]}
          onChange={setKind}
        />

        <div className={`photo-slot${shownPhoto ? ' has' : ''}`}>
          {shownPhoto ? (
            <>
              <img src={shownPhoto} alt="Foto del recuerdo" />
              <button
                type="button"
                className="circle-btn photo-remove"
                aria-label="Quitar foto"
                onClick={() => {
                  if (photo) URL.revokeObjectURL(photo.url);
                  setPhoto(null);
                  setRemovePhoto(true);
                }}
              >
                <IconClose size={18} />
              </button>
            </>
          ) : (
            <div className="photo-pick">
              <button type="button" className="btn btn-soft" onClick={() => camRef.current?.click()}>
                <IconCamera size={18} /> Hacer foto
              </button>
              <button type="button" className="btn btn-soft" onClick={() => galRef.current?.click()}>
                <IconImage size={18} /> Galería
              </button>
            </div>
          )}
          <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (onPhoto(e.target.files?.[0]), (e.target.value = ''))} />
          <input ref={galRef} type="file" accept="image/*" hidden onChange={(e) => (onPhoto(e.target.files?.[0]), (e.target.value = ''))} />
        </div>

        <label className="field">
          <span>Título</span>
          <input className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'especial' ? 'Nuestro aniversario' : 'La cena en la terraza'} required />
        </label>
        <label className="field">
          <span>Lo que queréis recordar</span>
          <textarea className="textarea" rows={4} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Cómo fue, qué sentisteis…" />
        </label>
        <div className="row" style={{ gap: 10 }}>
          <label className="field" style={{ flex: 1 }}>
            <span>
              <IconCalendar size={14} /> Fecha
            </span>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value || today)} required />
          </label>
          <label className="field" style={{ flex: 1 }}>
            <span>
              <IconClock size={14} /> Hora (opcional)
            </span>
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        <div className="field">
          <span>Lugar (opcional)</span>
          <PlacePicker value={place} onChange={setPlace} />
        </div>
        <p className="tiny muted" style={{ margin: 0 }}>
          Las fotos se guardan en privado y les quitamos la ubicación y otros datos ocultos antes de subirlas.
        </p>
        {save.isError && (
          <div className="error-box" role="alert">
            <span style={{ flex: 1 }}>{errorMessage(save.error)}</span>
            {errorCode(save.error) !== 'invalid_title' && (
              <button type="button" className="btn btn-soft btn-small" onClick={() => save.mutate()}>
                Reintentar
              </button>
            )}
          </div>
        )}
      </form>
      {guard.dialog}
    </main>
  );
}

export function MemoryDetail() {
  const { id } = useParams();
  const { me, partner } = useCtx();
  const memories = useMemories();
  const qc = useQueryClient();
  const back = useBack('/momentos');
  const [confirm, setConfirm] = useState(false);
  const m = memories.data?.find((x) => x.id === id);
  const photo = useFileUrl(m?.photoPath);
  const remove = useMutation({
    mutationFn: () => api().deleteMemory(m!.id),
    onSuccess: async () => {
      await Promise.all(['memories', 'stats'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      toast('Eliminado');
      back();
    },
  });

  if (memories.isLoading) {
    return (
      <main className="screen full">
        <TopBar back="/momentos" />
        <Loading />
      </main>
    );
  }
  if (memories.isError) {
    return (
      <main className="screen full">
        <TopBar back="/momentos" />
        <ErrorBox error={memories.error} onRetry={() => memories.refetch()} />
      </main>
    );
  }
  if (!m) {
    return (
      <main className="screen full">
        <TopBar back="/momentos" />
        <div className="empty">
          <h3>Este recuerdo ya no está</h3>
          <p>Puede que se haya eliminado o que ya no tengas acceso.</p>
        </div>
      </main>
    );
  }
  const author = m.authorId === me.id ? me : partner;
  const mine = m.authorId === me.id;

  return (
    <main className="screen full memory-detail">
      <div className="glow" />
      <TopBar
        back="/momentos"
        title={m.kind === 'especial' ? 'Día especial' : 'Recuerdo'}
        right={
          mine ? (
            <PushLink to={`/momentos/recuerdo/${m.id}/editar`} className="circle-btn" aria-label="Editar">
              <IconEdit />
            </PushLink>
          ) : undefined
        }
      />
      {m.photoPath && (photo.data ? <img className="memory-photo" src={photo.data} alt={m.title} /> : <div className="memory-photo skeleton" aria-hidden="true" />)}
      <div className="card" style={{ marginTop: m.photoPath ? -28 : 0, position: 'relative' }}>
        {m.kind === 'especial' && (
          <span className="badge-special">
            <IconStar size={11} filled /> Día especial
          </span>
        )}
        <h1 className="h1" style={{ fontSize: 24 }}>
          {m.title}
        </h1>
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          {longDate(m.happenedOn)}
          {m.happenedTime && ` · ${m.happenedTime}`}
        </p>
        {m.place && (
          <p className="small" style={{ margin: '6px 0 0', display: 'flex', gap: 6, alignItems: 'center', fontWeight: 750 }}>
            <IconPin size={16} /> {placeLabel(m.place)}
          </p>
        )}
        {m.body && <p className="memory-body">{m.body}</p>}
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          {author && <Avatar profile={author} size={26} />}
          <span className="tiny muted">Guardado por {mine ? 'ti' : author?.displayName ?? 'tu antigua pareja'}</span>
        </div>
      </div>
      {m.place?.lat != null && m.place.lon != null && (
        <div style={{ marginTop: 14 }}>
          <WorldMap label={`Mapa con ${m.place.name}`} pins={[{ id: m.id, lat: m.place.lat, lon: m.place.lon, label: m.place.name }]} focus={{ lat: m.place.lat, lon: m.place.lon }} highlight={new Set(m.place.countryCode ? [m.place.countryCode] : [])} />
        </div>
      )}
      {mine && (
        <button type="button" className="btn btn-ghost danger-text" style={{ marginTop: 14 }} onClick={() => setConfirm(true)}>
          <IconTrash size={18} /> Eliminar
        </button>
      )}
      <Dialog
        open={confirm}
        title="¿Eliminar este recuerdo?"
        confirmLabel={remove.isPending ? 'Eliminando…' : 'Eliminar'}
        danger
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirm(false)}
      >
        <p style={{ margin: 0 }}>Se borrará para los dos, con su foto. No se puede deshacer.</p>
        {remove.isError && <ErrorBox error={remove.error} compact />}
      </Dialog>
    </main>
  );
}
