// Notas compartidas: editor con negrita, cursiva, subrayado, listas y título. Se guarda como
// documento estructurado (nunca HTML libre), validado aquí y en el servidor, y se pinta escapado.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Avatar } from '../../components/Avatar';
import { IconBold, IconHeading, IconItalic, IconListBullet, IconListNumber, IconLock, IconTrash, IconUnderline } from '../../components/Icons';
import { Dialog, ErrorBox, Loading, Switch, TopBar, toast, useBack } from '../../components/ui';
import { api } from '../../data/api';
import { useNotes } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { Note, NoteColor, NoteDoc } from '../../data/types';
import { AppError, errorCode, errorMessage } from '../../lib/errors';
import { drafts } from '../../lib/misc';
import { docIsEmpty, docToHtml, htmlToDoc, noteDocValid } from '../../lib/notes';
import { longDate, dayKey } from '../../lib/time';

const COLORS: { id: NoteColor; name: string }[] = [
  { id: 'melocoton', name: 'Melocotón' },
  { id: 'lavanda', name: 'Lavanda' },
  { id: 'menta', name: 'Menta' },
  { id: 'rosa', name: 'Rosa' },
  { id: 'limon', name: 'Limón' },
];

type Draft = { color: NoteColor; doc: NoteDoc };
type Active = { b: boolean; i: boolean; u: boolean; ul: boolean; ol: boolean; h: boolean };

function exec(cmd: string, value?: string) {
  // execCommand sigue siendo la vía con mejor soporte para formato básico en contentEditable.
  document.execCommand(cmd, false, value);
}

function FeaturedSwitch({ note }: { note: Note }) {
  const { space } = useCtx();
  const qc = useQueryClient();
  const on = space.featuredNoteId === note.id;
  const m = useMutation({
    mutationFn: (v: boolean) => api().setFeaturedNote(v ? note.id : null),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ctx'] }),
  });
  return (
    <div className="list-item" style={{ marginTop: 12 }}>
      <span style={{ flex: 1 }}>
        <strong style={{ display: 'block' }}>Destacar en Hoy</strong>
        <span className="tiny muted">Aparece en el widget de nota destacada de los dos.</span>
      </span>
      <Switch checked={on} label={`Destacar en Hoy: ${on ? 'sí' : 'no'}`} disabled={m.isPending} onChange={(v) => m.mutate(v)} />
    </div>
  );
}

function NoteViewer({ note }: { note: Note }) {
  const { partner, tz } = useCtx();
  return (
    <main className="screen full">
      <div className="glow" />
      <TopBar back="/hoy" title="Nota compartida" />
      <article className={`note-sheet tone-${note.color}`}>
        <div className="note-content" dangerouslySetInnerHTML={{ __html: docToHtml(note.doc) }} />
      </article>
      <div className="row" style={{ gap: 8, marginTop: 12 }}>
        {partner && <Avatar profile={partner} size={28} />}
        <span className="small muted">
          De {partner?.displayName ?? 'tu antigua pareja'} · {longDate(dayKey(note.updatedAt, tz))}
        </span>
      </div>
      <FeaturedSwitch note={note} />
      <p className="tiny muted row" style={{ gap: 6, marginTop: 10 }}>
        <IconLock size={14} /> Solo quien la escribió puede editarla.
      </p>
    </main>
  );
}

function Editor({ note }: { note?: Note }) {
  const { me } = useCtx();
  const qc = useQueryClient();
  const back = useBack('/hoy');
  const key = `${me.id}:note:${note?.id ?? 'nueva'}`;
  const saved = drafts.get<Draft>(key);
  const [color, setColor] = useState<NoteColor>(saved?.color ?? note?.color ?? 'melocoton');
  const [restored] = useState(!!saved);
  const [active, setActive] = useState<Active>({ b: false, i: false, u: false, ul: false, ol: false, h: false });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  useLayoutEffect(() => {
    if (ref.current) ref.current.innerHTML = docToHtml(saved?.doc ?? note?.doc ?? []);
    // Solo al montar: después, el contenido lo gestiona el propio editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshActive = useCallback(() => {
    const sel = document.getSelection();
    if (!sel || !ref.current?.contains(sel.anchorNode)) return;
    const block = (document.queryCommandValue('formatBlock') || '').toLowerCase();
    setActive({
      b: document.queryCommandState('bold'),
      i: document.queryCommandState('italic'),
      u: document.queryCommandState('underline'),
      ul: document.queryCommandState('insertUnorderedList'),
      ol: document.queryCommandState('insertOrderedList'),
      h: /^h[1-6]$/.test(block),
    });
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', refreshActive);
    return () => document.removeEventListener('selectionchange', refreshActive);
  }, [refreshActive]);

  const saveDraft = (c = color) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (ref.current) drafts.set(key, { color: c, doc: htmlToDoc(ref.current) });
    }, 400);
  };

  const save = useMutation({
    mutationFn: async () => {
      const doc = htmlToDoc(ref.current!);
      if (docIsEmpty(doc)) throw new AppError('empty_note');
      if (!noteDocValid(doc)) throw new AppError('note_too_long');
      return note ? api().updateNote(note.id, { color, doc }) : api().createNote({ color, doc });
    },
    onSuccess: async () => {
      window.clearTimeout(timer.current);
      drafts.clear(key);
      await qc.invalidateQueries({ queryKey: ['notes'] });
      toast(note ? 'Nota actualizada' : 'Nota compartida', 'ok');
      back();
    },
  });

  const remove = useMutation({
    mutationFn: () => api().deleteNote(note!.id),
    onSuccess: async () => {
      drafts.clear(key);
      await Promise.all([qc.invalidateQueries({ queryKey: ['notes'] }), qc.invalidateQueries({ queryKey: ['ctx'] })]);
      toast('Nota eliminada');
      back();
    },
  });

  const tool = (label: string, on: boolean, icon: React.ReactNode, run: () => void) => (
    <button
      type="button"
      className="tool-btn"
      aria-label={label}
      aria-pressed={on}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        ref.current?.focus();
        run();
        refreshActive();
        saveDraft();
      }}
    >
      {icon}
    </button>
  );

  return (
    <main className="screen full note-editor">
      <div className="glow" />
      <TopBar
        back="/hoy"
        title={note ? 'Editar nota' : 'Nueva nota'}
        right={
          <button type="button" className="btn btn-primary btn-small" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Guardando…' : 'Guardar'}
          </button>
        }
      />
      {restored && <p className="info-note small">Hemos recuperado lo que no llegaste a guardar.</p>}

      <div className="note-colors" role="radiogroup" aria-label="Color de la nota">
        {COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={color === c.id}
            aria-label={c.name}
            className={`color-dot tone-${c.id}`}
            onClick={() => {
              setColor(c.id);
              saveDraft(c.id);
            }}
          />
        ))}
      </div>

      <div className={`note-sheet tone-${color}`}>
        <div
          ref={ref}
          className="note-content editable"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Texto de la nota"
          data-placeholder="Escribe aquí tu nota…"
          onFocus={() => {
            exec('defaultParagraphSeparator', 'p');
            exec('styleWithCSS', 'false');
          }}
          onInput={() => saveDraft()}
          onKeyUp={refreshActive}
          onPaste={(e) => {
            e.preventDefault();
            exec('insertText', e.clipboardData.getData('text/plain'));
          }}
          onDrop={(e) => e.preventDefault()}
        />
      </div>

      {save.isError && (
        <div className="error-box" role="alert" style={{ marginTop: 10 }}>
          <span style={{ flex: 1 }}>{errorMessage(save.error)}</span>
          {!['empty_note', 'note_too_long'].includes(errorCode(save.error)) && (
            <button type="button" className="btn btn-soft btn-small" onClick={() => save.mutate()}>
              Reintentar
            </button>
          )}
        </div>
      )}

      {note && (
        <>
          <FeaturedSwitch note={note} />
          <button type="button" className="btn btn-ghost danger-text" style={{ marginTop: 8 }} onClick={() => setConfirmDelete(true)}>
            <IconTrash size={18} /> Eliminar nota
          </button>
        </>
      )}

      <div className="note-toolbar" role="toolbar" aria-label="Formato">
        {/* Mismo orden que la barra de la referencia: estilos de texto, listas y título al final. */}
        {tool('Negrita', active.b, <IconBold />, () => exec('bold'))}
        {tool('Cursiva', active.i, <IconItalic />, () => exec('italic'))}
        {tool('Subrayado', active.u, <IconUnderline />, () => exec('underline'))}
        {tool('Lista con viñetas', active.ul, <IconListBullet />, () => exec('insertUnorderedList'))}
        {tool('Lista numerada', active.ol, <IconListNumber />, () => exec('insertOrderedList'))}
        {tool('Título', active.h, <IconHeading />, () => exec('formatBlock', active.h ? 'P' : 'H3'))}
      </div>

      <Dialog
        open={confirmDelete}
        title="¿Eliminar esta nota?"
        confirmLabel={remove.isPending ? 'Eliminando…' : 'Eliminar'}
        danger
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirmDelete(false)}
      >
        <p style={{ margin: 0 }}>Desaparecerá para los dos. No se puede deshacer.</p>
        {remove.isError && <ErrorBox error={remove.error} compact />}
      </Dialog>
    </main>
  );
}

export default function NoteEditor() {
  const { id } = useParams();
  const { me } = useCtx();
  const notes = useNotes();
  if (!id) return <Editor />;
  if (notes.isLoading) {
    return (
      <main className="screen full">
        <TopBar back="/hoy" />
        <Loading />
      </main>
    );
  }
  if (notes.isError) {
    return (
      <main className="screen full">
        <TopBar back="/hoy" />
        <ErrorBox error={notes.error} onRetry={() => notes.refetch()} />
      </main>
    );
  }
  const note = notes.data?.find((n) => n.id === id);
  if (!note) {
    return (
      <main className="screen full">
        <TopBar back="/hoy" />
        <div className="empty">
          <h3>Esta nota ya no está</h3>
          <p>Puede que se haya eliminado o que ya no tengas acceso a ella.</p>
        </div>
      </main>
    );
  }
  return note.authorId === me.id ? <Editor key={note.id} note={note} /> : <NoteViewer note={note} />;
}
