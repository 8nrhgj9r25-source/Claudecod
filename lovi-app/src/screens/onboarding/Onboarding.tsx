// Alta: nombre, avatar, crear espacio o unirse (o saltar), temas e introducción.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AvatarPicker } from '../../components/AvatarPicker';
import { Face } from '../../components/Faces';
import { FormatArt, HeartsArt, MapArt } from '../../components/Illustrations';
import { ErrorBox, TopBar, usePushNavigate } from '../../components/ui';
import { api } from '../../data/api';
import { useCtx } from '../../data/session';
import { InvitePanel, JoinPanel, pendingInvite } from '../link/Link';
import { TopicsList } from '../perfil/Topics';

function Steps({ n, total = 5 }: { n: number; total?: number }) {
  return (
    <div className="steps" aria-label={`Paso ${n} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < n ? 'on' : ''} />
      ))}
    </div>
  );
}

export function NameStep() {
  const { me } = useCtx();
  const qc = useQueryClient();
  const go = usePushNavigate();
  const [name, setName] = useState(me.displayName);
  const save = useMutation({
    mutationFn: () => api().updateProfile({ displayName: name.trim() }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['ctx'] });
      go('/alta/avatar');
    },
  });
  return (
    <main className="screen full onb">
      <div className="glow" />
      <Steps n={1} />
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) save.mutate();
        }}
      >
        <h1 className="h1 rise">¿Cómo te llamas?</h1>
        <p className="muted rise d1" style={{ margin: 0 }}>
          Así te verá tu pareja en lovi.
        </p>
        <input
          className="input big-input rise d2"
          value={name}
          maxLength={40}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="next"
          onChange={(e) => setName(e.target.value)}
          placeholder="Tu nombre"
          aria-label="Tu nombre"
          autoFocus
        />
        {save.isError && <ErrorBox error={save.error} />}
        {name.trim() && (
          <div className="cta-dock">
            <button className="btn btn-primary btn-block" disabled={save.isPending}>
              {save.isPending ? 'Guardando…' : 'Continuar'}
            </button>
          </div>
        )}
      </form>
    </main>
  );
}

export function AvatarStep() {
  const { me } = useCtx();
  const qc = useQueryClient();
  const go = usePushNavigate();
  const [seed, setSeed] = useState(me.avatarSeed);
  const [usePhoto, setUsePhoto] = useState(!!me.avatarPath);

  const save = useMutation({
    mutationFn: () => api().updateProfile({ avatarSeed: seed, avatarPath: usePhoto ? me.avatarPath : null }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['ctx'] });
      go(pendingInvite.get() ? '/alta/unirme' : '/alta/espacio');
    },
  });

  return (
    <main className="screen full onb">
      <div className="glow" />
      <TopBar back="/alta/nombre" />
      <Steps n={2} />
      <h1 className="h1 rise">Elige tu avatar</h1>
      <p className="muted rise d1" style={{ margin: '6px 0 0' }}>
        Puedes cambiarlo cuando quieras en Perfil.
      </p>
      <div className="rise d2">
        <AvatarPicker me={me} seed={seed} onSeed={setSeed} usePhoto={usePhoto} onUsePhoto={setUsePhoto} />
      </div>
      {save.isError && <ErrorBox error={save.error} />}
      <div className="cta-dock">
        <button type="button" className="btn btn-primary btn-block" disabled={save.isPending} onClick={() => save.mutate()}>
          Continuar
        </button>
      </div>
    </main>
  );
}

export function SpaceStep() {
  const { partner } = useCtx();
  const go = usePushNavigate();
  useEffect(() => {
    if (partner) go('/alta/temas', { replace: true });
  }, [partner, go]);
  return (
    <main className="screen full onb">
      <div className="glow" />
      <TopBar back="/alta/avatar" />
      <Steps n={3} />
      <h1 className="h1 rise">Vuestro espacio</h1>
      <p className="muted rise d1" style={{ margin: '6px 0 18px' }}>
        lovi es para dos. Crea el espacio e invita a tu pareja, o únete al suyo.
      </p>
      <div className="stack">
        <button type="button" className="card choice-card tone-rosa rise d2" onClick={() => go('/alta/invitar')}>
          <HeartsArt size={64} />
          <span>
            <strong>Crear nuestro espacio</strong>
            <span className="small muted">Te damos un enlace y un código para tu pareja.</span>
          </span>
        </button>
        <button type="button" className="card choice-card tone-lavanda rise d3" onClick={() => go('/alta/unirme')}>
          <FormatArt format="quien" size={64} />
          <span>
            <strong>Unirme a mi pareja</strong>
            <span className="small muted">Si ya te ha invitado, escribe su código.</span>
          </span>
        </button>
      </div>
      <div className="cta-dock">
        <button type="button" className="btn btn-ghost btn-block" onClick={() => go('/alta/temas')}>
          Ahora no, empezar sin pareja
        </button>
        <p className="tiny muted center" style={{ margin: '2px 0 0' }}>
          Podrás registrar tus estados e invitar más tarde desde Perfil.
        </p>
      </div>
    </main>
  );
}

export function InviteStep() {
  const go = usePushNavigate();
  return (
    <main className="screen full onb">
      <div className="glow" />
      <TopBar back="/alta/espacio" />
      <Steps n={3} />
      <h1 className="h1">Invita a tu pareja</h1>
      <p className="muted" style={{ margin: '6px 0 14px' }}>
        Comparte el enlace o dile el código. Solo sirve una vez.
      </p>
      <InvitePanel onContinue={() => go('/alta/temas')} />
      <div className="cta-dock">
        <button type="button" className="btn btn-ghost btn-block" onClick={() => go('/alta/temas')}>
          Lo haré más tarde
        </button>
      </div>
    </main>
  );
}

export function JoinStep() {
  const go = usePushNavigate();
  const token = pendingInvite.get();
  return (
    <main className="screen full onb">
      <div className="glow" />
      <TopBar back="/alta/espacio" />
      <Steps n={3} />
      <h1 className="h1">Únete a tu pareja</h1>
      <p className="muted" style={{ margin: '6px 0 14px' }}>
        Verás quién te invita antes de confirmar.
      </p>
      <JoinPanel token={token} onDone={() => go('/alta/temas', { replace: true })} />
    </main>
  );
}

export function TopicsStep() {
  const go = usePushNavigate();
  return (
    <main className="screen full onb">
      <div className="glow" />
      <Steps n={4} />
      <h1 className="h1 rise">¿De qué os apetece hablar?</h1>
      <p className="muted rise d1" style={{ margin: '6px 0 14px' }}>
        Solo veréis preguntas de los temas que tengáis en común. Los sensibles necesitan el sí de los dos, y cualquier pregunta se puede saltar.
      </p>
      <TopicsList />
      <div className="cta-dock">
        <button type="button" className="btn btn-primary btn-block" onClick={() => go('/alta/intro')}>
          Continuar
        </button>
      </div>
    </main>
  );
}

const SLIDES = [
  {
    title: 'Cada día, una pregunta',
    line: '¿Cuánto cariño sientes ahora mismo?',
    caption: 'Elige una cara, añade qué te vendría bien y compártelo cuando quieras.',
    art: (
      <div className="slide-faces">
        {[1, 2, 3, 4, 5].map((l) => (
          <Face key={l} level={l as 1 | 2 | 3 | 4 | 5} size={52} />
        ))}
      </div>
    ),
  },
  {
    title: 'Jugad y conoceos',
    line: 'Preguntas, retos de dibujo y fotos',
    caption: 'Las respuestas son privadas hasta que respondáis los dos.',
    art: (
      <div className="slide-cards">
        <FormatArt format="conversacion" size={84} />
        <FormatArt format="dibujo" size={84} />
        <FormatArt format="esto" size={84} />
      </div>
    ),
  },
  {
    title: 'Guardad vuestros momentos',
    line: 'Recuerdos, días especiales y lugares',
    caption: 'Un diario con mapa, solo para vosotros. Sin seguimiento de ubicación.',
    art: <MapArt size={200} />,
  },
];

export function IntroStep() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const done = useMutation({
    mutationFn: () => api().updateProfile({ onboarded: true }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['ctx'] });
      navigate('/hoy', { replace: true });
    },
  });
  const goTo = (n: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };
  return (
    <main className="screen full onb intro">
      <div className="glow" />
      <Steps n={5} />
      <div
        ref={ref}
        className="slides"
        onScroll={(e) => {
          const el = e.currentTarget;
          setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {SLIDES.map((s, k) => (
          <section key={s.title} className={`slide${k === i ? ' active' : ''}`} aria-hidden={k !== i}>
            <h1 className="h1 s-title">{s.title}</h1>
            <p className="s-line">{s.line}</p>
            <div className="s-art">{s.art}</div>
            <p className="s-caption muted">{s.caption}</p>
          </section>
        ))}
      </div>
      <div className="dots" role="tablist" aria-label="Diapositivas">
        {SLIDES.map((s, k) => (
          <button key={s.title} type="button" role="tab" aria-selected={k === i} aria-label={s.title} onClick={() => goTo(k)} />
        ))}
      </div>
      {done.isError && <ErrorBox error={done.error} />}
      <div className="cta-dock">
        {i < SLIDES.length - 1 ? (
          <button type="button" className="btn btn-primary btn-block" onClick={() => goTo(i + 1)}>
            Siguiente
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-block" disabled={done.isPending} onClick={() => done.mutate()}>
            Empezar
          </button>
        )}
      </div>
    </main>
  );
}
