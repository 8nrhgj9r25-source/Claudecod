import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { Access, AuthCallback, Welcome } from '../screens/auth/Auth';
import Hoy from '../screens/hoy/Hoy';
import JoinRoute from '../screens/link/JoinRoute';
import { Diary, History } from '../screens/momentos/Momentos';
import { AvatarStep, IntroStep, InviteStep, JoinStep, NameStep, SpaceStep, TopicsStep } from '../screens/onboarding/Onboarding';
import TopicsScreen from '../screens/perfil/Topics';
import { PublicOnly, RequireAuth, RequireOnboarded, Root, RouteError, TabsLayout } from './Shell';

// Pantallas cargadas bajo demanda (el mapa, el lienzo y el editor no pesan en la primera carga).
// Se precargan en segundo plano tras el primer pintado para que las transiciones no esperen.
function lazyScreen(load: () => Promise<object>, name = 'default') {
  const C = lazy(async () => ({ default: (await load())[name as keyof object] as ComponentType }));
  return (
    <Suspense fallback={<main className="screen" aria-busy="true" />}>
      <C />
    </Suspense>
  );
}

const jugar = () => import('../screens/jugar/Jugar');
const perfil = () => import('../screens/perfil/Perfil');
const momentos = () => import('../screens/momentos/MemoryScreens');
const avisos = () => import('../screens/avisos/Avisos');
const actividad = () => import('../screens/actividad/Actividad');
const notas = () => import('../screens/notas/NoteEditor');
const mapa = () => import('../screens/momentos/MapScreen');

export function prefetchScreens() {
  for (const load of [jugar, avisos, perfil, actividad, notas, momentos, mapa]) void load().catch(() => {});
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/hoy" replace /> },
      {
        path: 'bienvenida',
        element: (
          <PublicOnly>
            <Welcome />
          </PublicOnly>
        ),
      },
      {
        path: 'acceso',
        element: (
          <PublicOnly>
            <Access />
          </PublicOnly>
        ),
      },
      { path: 'auth/callback', element: <AuthCallback /> },
      { path: 'unirme', element: <JoinRoute /> },
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'alta',
            children: [
              { index: true, element: <Navigate to="/alta/nombre" replace /> },
              { path: 'nombre', element: <NameStep /> },
              { path: 'avatar', element: <AvatarStep /> },
              { path: 'espacio', element: <SpaceStep /> },
              { path: 'invitar', element: <InviteStep /> },
              { path: 'unirme', element: <JoinStep /> },
              { path: 'temas', element: <TopicsStep /> },
              { path: 'intro', element: <IntroStep /> },
            ],
          },
          {
            element: <RequireOnboarded />,
            children: [
              {
                element: <TabsLayout />,
                children: [
                  { path: 'hoy', element: <Hoy /> },
                  { path: 'jugar', element: lazyScreen(jugar, 'default') },
                  { path: 'jugar/formato/:format', element: lazyScreen(jugar, 'FormatScreen') },
                  { path: 'jugar/tema/:topic', element: lazyScreen(jugar, 'TopicScreen') },
                  { path: 'momentos', element: <Diary /> },
                  { path: 'momentos/historial', element: <History /> },
                  { path: 'avisos', element: lazyScreen(avisos) },
                  { path: 'perfil', element: lazyScreen(perfil, 'default') },
                ],
              },
              { path: 'actividad/:id', element: lazyScreen(actividad) },
              { path: 'notas/nueva', element: lazyScreen(notas) },
              { path: 'notas/:id', element: lazyScreen(notas) },
              { path: 'momentos/recuerdo/nuevo', element: lazyScreen(momentos, 'MemoryEditor') },
              { path: 'momentos/recuerdo/:id', element: lazyScreen(momentos, 'MemoryDetail') },
              { path: 'momentos/recuerdo/:id/editar', element: lazyScreen(momentos, 'MemoryEditor') },
              { path: 'momentos/mapa', element: lazyScreen(mapa) },
              { path: 'perfil/editar', element: lazyScreen(perfil, 'EditProfile') },
              { path: 'perfil/relacion', element: lazyScreen(perfil, 'Relationship') },
              { path: 'perfil/temas', element: <TopicsScreen /> },
              { path: 'perfil/widgets', element: lazyScreen(perfil, 'WidgetsSettings') },
              { path: 'perfil/avisos', element: lazyScreen(perfil, 'NoticeSettings') },
              { path: 'perfil/privacidad', element: lazyScreen(perfil, 'Privacy') },
              { path: 'perfil/invitar', element: lazyScreen(perfil, 'InviteScreen') },
              { path: 'perfil/unirme', element: lazyScreen(perfil, 'JoinScreen') },
            ],
          },
        ],
      },
      { path: '*', element: <RouteError /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
