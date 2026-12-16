// Temas: cada persona da su consentimiento; un tema solo aparece si está activo para los dos.
import { useMutation } from '@tanstack/react-query';
import { TOPICS } from '../../catalog/catalog';
import { IconLock } from '../../components/Icons';
import { ErrorBox, Skeleton, Switch, TopBar, useBack } from '../../components/ui';
import { api } from '../../data/api';
import { useInvalidate, useTopicPrefs } from '../../data/hooks';
import { useCtx } from '../../data/session';

export function TopicsList() {
  const { partner } = useCtx();
  const prefs = useTopicPrefs();
  const invalidate = useInvalidate();
  const toggle = useMutation({
    mutationFn: ({ topic, on }: { topic: string; on: boolean }) => api().setTopicPref(topic, on),
    onSuccess: () => invalidate('topicPrefs', 'daily', 'activities'),
  });
  if (prefs.isLoading) return <Skeleton h={300} />;
  if (prefs.isError) return <ErrorBox error={prefs.error} onRetry={() => prefs.refetch()} />;
  const mine = prefs.data!.mine;
  const theirs = prefs.data!.partner;
  return (
    <div className="list" role="list">
      {TOPICS.map((t) => {
        const on = mine[t.id];
        const both = on && (!theirs || theirs[t.id]);
        return (
          <div key={t.id} className="list-item" role="listitem">
            <span className="icon-bubble" aria-hidden="true">
              {t.sensitive ? <IconLock size={18} /> : <span style={{ fontWeight: 900 }}>{t.name[0]}</span>}
            </span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontWeight: 800 }}>{t.name}</span>
              <span className="tiny muted">
                {t.sensitive ? 'Sensible · ' : ''}
                {partner && theirs
                  ? both
                    ? 'Activo para los dos'
                    : on
                      ? `Falta el sí de ${partner.displayName}`
                      : theirs[t.id]
                        ? `${partner.displayName} ya ha dicho que sí`
                        : 'Desactivado'
                  : on
                    ? 'Activado'
                    : 'Desactivado'}
              </span>
            </span>
            <Switch
              checked={on}
              label={`${t.name}: ${on ? 'activado' : 'desactivado'}`}
              disabled={toggle.isPending}
              onChange={(v) => toggle.mutate({ topic: t.id, on: v })}
            />
          </div>
        );
      })}
      {toggle.isError && <ErrorBox error={toggle.error} compact />}
    </div>
  );
}

export default function TopicsScreen() {
  const back = useBack('/perfil');
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar onBack={back} title="Temas" />
      <p className="small muted" style={{ margin: '4px 0 14px' }}>
        Las preguntas de cada tema solo aparecen si los dos lo tenéis activado. Puedes cambiarlo cuando quieras.
      </p>
      <TopicsList />
    </main>
  );
}
