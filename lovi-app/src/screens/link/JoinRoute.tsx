// Destino del enlace de invitación (/unirme#t=…). El token viaja en el fragmento: no llega a
// ningún servidor ni a los registros; se guarda solo en esta pestaña y se borra de la barra de direcciones.
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Brand } from '../../components/Brand';
import { TopBar } from '../../components/ui';
import { useSession } from '../../data/session';
import { rememberAfterLogin, Splash } from '../../app/Shell';
import { JoinPanel, pendingInvite } from './Link';

export default function JoinRoute() {
  const s = useSession();
  const navigate = useNavigate();
  const [token] = useState(() => {
    const m = window.location.hash.match(/t=([A-Za-z0-9_-]{32})/);
    if (m) {
      pendingInvite.set(m[1]);
      window.history.replaceState(window.history.state, '', `${import.meta.env.BASE_URL}unirme`);
      return m[1];
    }
    return pendingInvite.get();
  });

  useEffect(() => {
    if (s.status === 'signedOut') rememberAfterLogin('/unirme');
  }, [s.status]);

  if (s.status === 'loading') return <Splash />;
  if (s.status === 'signedOut') return <Navigate to="/bienvenida" replace />;
  if (s.status === 'ready' && !s.ctx?.me.onboardedAt) return <Navigate to="/alta/nombre" replace />;
  if (s.status !== 'ready') return <Splash />;

  return (
    <main className="screen full onb">
      <div className="glow" />
      <TopBar back="/hoy" />
      <div className="center" style={{ margin: '4px 0 14px' }}>
        <Brand height={30} />
      </div>
      {s.ctx?.partner ? (
        <div className="empty">
          <h3>Ya tienes pareja vinculada</h3>
          <p>Para unirte a otro espacio, primero desvincúlate en Perfil. Nada se mezcla sin tu confirmación.</p>
        </div>
      ) : (
        <JoinPanel
          token={token}
          onDone={() => {
            navigate('/hoy', { replace: true });
          }}
        />
      )}
    </main>
  );
}
