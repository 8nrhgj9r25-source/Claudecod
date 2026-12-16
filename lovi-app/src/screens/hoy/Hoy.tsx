// Hoy: abrir la app → ver cómo está tu pareja, qué le ayudaría y compartir lo tuyo en dos toques.
import { CoupleHeader } from './CoupleHeader';
import { AlertCards, AngerButton, PartnerStatus, ShareMood } from './MoodBlock';
import { DailySection, NotesSection, Recommendations, StatsSection, WidgetsSection } from './Sections';

export default function Hoy() {
  return (
    <main className="screen hoy">
      <div className="glow" />
      <CoupleHeader />
      <PartnerStatus />
      <AlertCards />
      <ShareMood />
      <div className="anger-row">
        <AngerButton />
      </div>
      <DailySection />
      <NotesSection />
      <Recommendations />
      <WidgetsSection />
      <StatsSection />
    </main>
  );
}
