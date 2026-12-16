// Mapa de recuerdos: lugares elegidos a mano en cada recuerdo y países visitados.
import { useMemo, useState } from 'react';
import { IconPin, IconPlus } from '../../components/Icons';
import { MapArt } from '../../components/Illustrations';
import { ErrorBox, Loading, PushLink, TopBar } from '../../components/ui';
import { useMemories } from '../../data/hooks';
import { shortDate } from '../../lib/time';
import worldNames from './countryNames';
import { WorldMap, type Pin } from './WorldMap';

export default function MapScreen() {
  const memories = useMemories();
  const [sel, setSel] = useState<string | null>(null);
  const list = memories.data ?? [];
  const pins: Pin[] = useMemo(
    () => list.filter((m) => m.place?.lat != null && m.place.lon != null).map((m) => ({ id: m.id, lat: m.place!.lat!, lon: m.place!.lon!, label: m.title })),
    [list],
  );
  const countries = useMemo(() => new Set(list.map((m) => m.place?.countryCode).filter((c): c is string => !!c)), [list]);
  const selected = list.find((m) => m.id === sel);

  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/momentos" title="Mapa de recuerdos" />
      {memories.isLoading ? (
        <Loading />
      ) : memories.isError ? (
        <ErrorBox error={memories.error} onRetry={() => memories.refetch()} />
      ) : (
        <>
          <div className="map-stats">
            <div>
              <strong>{countries.size}</strong>
              <span>{countries.size === 1 ? 'país visitado' : 'países visitados'}</span>
            </div>
            <div>
              <strong>{pins.length}</strong>
              <span>{pins.length === 1 ? 'lugar' : 'lugares'}</span>
            </div>
          </div>
          <WorldMap label={`Mapa con ${pins.length} lugares y ${countries.size} países visitados`} highlight={countries} pins={pins} onPin={setSel} />
          {selected ? (
            <PushLink to={`/momentos/recuerdo/${selected.id}`} className="card map-selected">
              <IconPin size={18} />
              <span style={{ flex: 1 }}>
                <strong style={{ display: 'block' }}>{selected.title}</strong>
                <span className="tiny muted">
                  {shortDate(selected.happenedOn)} · {selected.place?.name}
                </span>
              </span>
            </PushLink>
          ) : pins.length > 0 ? (
            <p className="small muted" style={{ marginTop: 10 }}>
              Toca un punto para ver su recuerdo. Arrastra o pellizca para moverte.
            </p>
          ) : null}
          {pins.length === 0 && (
            <div className="empty">
              <MapArt size={130} />
              <h3>Aún no hay lugares</h3>
              <p>Al guardar un recuerdo, añade el lugar buscando la ciudad o tocándolo en el mapa. lovi no usa tu ubicación.</p>
              <PushLink to="/momentos/recuerdo/nuevo?tipo=recuerdo" className="btn btn-primary">
                <IconPlus size={18} /> Nuevo recuerdo
              </PushLink>
            </div>
          )}
          {countries.size > 0 && (
            <section className="section" aria-labelledby="map-countries">
              <h2 id="map-countries" className="h2" style={{ marginBottom: 8 }}>
                Países
              </h2>
              <div className="chips-wrap">
                {[...countries]
                  .map((c) => worldNames[c] ?? c)
                  .sort((a, b) => a.localeCompare(b, 'es'))
                  .map((n) => (
                    <span key={n} className="chip static">
                      {n}
                    </span>
                  ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
