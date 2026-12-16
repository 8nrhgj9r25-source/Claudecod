// Textos de producto (con la ortografía exacta de los niveles).
import type { AlertNeed, Format, Level, Need, NoticeKind } from '../data/types';

export const LEVELS: { level: Level; name: string; color: string; ink: string; mood: string }[] = [
  { level: 1, name: 'onlovi', color: '#FFD1DB', ink: '#49182B', mood: 'apagada' },
  { level: 2, name: 'poco lovi', color: '#FF9DB2', ink: '#49182B', mood: 'un poco triste' },
  { level: 3, name: 'lovi', color: '#F4618C', ink: '#FFF7F7', mood: 'sonrisa tranquila' },
  { level: 4, name: 'muy lovi', color: '#CE245C', ink: '#FFF7F7', mood: 'sonrisa amplia' },
  { level: 5, name: 'lovisimo', color: '#800E35', ink: '#FFF7F7', mood: 'muy feliz' },
];

export const levelName = (l: Level) => LEVELS[l - 1].name;
export const levelColor = (l: Level) => LEVELS[l - 1].color;

export const NEEDS: { id: Need; label: string; want: string; gesture: string; sent: string; received: (name: string) => string }[] = [
  { id: 'abrazo', label: 'Un abrazo', want: 'un abrazo', gesture: 'Te mando un abrazo', sent: 'Le has mandado un abrazo', received: (n) => `${n} te manda un abrazo` },
  { id: 'rato', label: 'Un rato contigo', want: 'un rato contigo', gesture: 'Busquemos un rato', sent: 'Le has dicho «Busquemos un rato»', received: (n) => `${n} dice: busquemos un rato` },
  { id: 'escucha', label: 'Que me escuches', want: 'que le escuches', gesture: 'Te escucho', sent: 'Le has dicho «Te escucho»', received: (n) => `${n} te escucha` },
  { id: 'espacio', label: 'Un poco de espacio', want: 'un poco de espacio', gesture: 'Lo entiendo', sent: 'Le has dicho «Lo entiendo»', received: (n) => `${n} lo entiende` },
];

export const needInfo = (n: Need) => NEEDS.find((x) => x.id === n)!;

export const ALERT_NEEDS: { id: AlertNeed; label: string; tail: string }[] = [
  { id: 'hablar', label: 'Quiero hablar', tail: 'y quiere hablar' },
  { id: 'rato', label: 'Necesito un rato', tail: 'y necesita un rato' },
  { id: 'saber', label: 'Solo quería que lo supieras', tail: '· solo quería que lo supieras' },
];

export const alertInfo = (n: AlertNeed) => ALERT_NEEDS.find((x) => x.id === n)!;

export const FORMATS: { id: Format; name: string; short: string; tone: string; action: string; blurb: string }[] = [
  { id: 'conversacion', name: 'Conversación', short: 'Hablar', tone: 'tone-melocoton', action: 'Responder', blurb: 'Preguntas para conoceros un poco más.' },
  { id: 'quien', name: '¿Quién es más probable que…?', short: '¿Quién…?', tone: 'tone-lavanda', action: 'Elegir', blurb: 'Elegid sin pensarlo demasiado.' },
  { id: 'esto', name: 'Esto o aquello', short: 'Esto o aquello', tone: 'tone-menta', action: 'Elegir', blurb: 'Dos opciones, una elección.' },
  { id: 'nunca', name: 'Yo nunca', short: 'Yo nunca', tone: 'tone-limon', action: 'Contestar', blurb: '¿Lo has hecho o no? Sin juicios.' },
  { id: 'foto', name: 'Foto', short: 'Foto', tone: 'tone-rosa', action: 'Hacer foto', blurb: 'Una imagen vale por mil mensajes.' },
  { id: 'dibujo', name: 'Dibujo', short: 'Dibujo', tone: 'tone-lavanda', action: 'Dibujar', blurb: 'Retos para dibujar con el dedo.' },
];

export const formatInfo = (f: Format) => FORMATS.find((x) => x.id === f)!;

export const NOTICE_TEXT: Record<NoticeKind, (actor: string, data: Record<string, unknown>) => string> = {
  gesture: (a, d) => {
    const g = NEEDS.find((n) => n.id === d.kind);
    return g ? g.received(a) : `${a} te ha respondido`;
  },
  alert: (a, d) => `${a} está de enfado ${alertInfo((d.need as AlertNeed) ?? 'saber').tail}`,
  alert_ack: (a) => `${a} te ha leído ❤️`,
  alert_resolved: (a) => `A ${a} ya se le pasó el enfado`,
  note: (a) => `${a} ha dejado una nota compartida`,
  memory: (a, d) => (d.kind === 'especial' ? `${a} ha guardado un día especial` : `${a} ha guardado un recuerdo`),
  activity_answer: (a) => `${a} ha respondido. Te toca para ver su respuesta`,
  activity_revealed: () => 'Ya podéis ver vuestras respuestas',
  partner_joined: (a) => `${a} se ha unido a vuestro espacio`,
  unlinked: (a) => `${a} ha cerrado el espacio compartido`,
};
