// Selector de avatar: ilustraciones propias generadas por semilla o una foto propia sin metadatos.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../data/api';
import type { Profile } from '../data/types';
import { errorMessage } from '../lib/errors';
import { sanitizeImage } from '../lib/images';
import { Avatar, AvatarArt } from './Avatar';
import { IconCamera, IconFlip } from './Icons';

const randomSeeds = () => Array.from({ length: 6 }, () => Math.floor(Math.random() * 1000000));

export function AvatarPicker({
  me,
  seed,
  onSeed,
  usePhoto,
  onUsePhoto,
  size = 200,
}: {
  me: Profile;
  seed: number;
  onSeed: (s: number) => void;
  usePhoto: boolean;
  onUsePhoto: (v: boolean) => void;
  size?: number;
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [options, setOptions] = useState(randomSeeds);
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const clean = await sanitizeImage(file, { maxSide: 512, square: true });
      const path = await api().uploadAvatar(clean);
      await api().updateProfile({ avatarPath: path });
    },
    onSuccess: async () => {
      onUsePhoto(true);
      await qc.invalidateQueries({ queryKey: ['ctx'] });
    },
  });

  return (
    <>
      <div className="avatar-hero">{usePhoto && me.avatarPath ? <Avatar profile={me} size={size} /> : <AvatarArt seed={seed} size={size} />}</div>
      <div className="avatar-grid" role="radiogroup" aria-label="Avatares">
        {[seed, ...options.filter((o) => o !== seed)].slice(0, 6).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={!usePhoto && s === seed}
            aria-label="Avatar ilustrado"
            className={`avatar-opt${!usePhoto && s === seed ? ' on' : ''}`}
            onClick={() => {
              onSeed(s);
              onUsePhoto(false);
            }}
          >
            <AvatarArt seed={s} size={50} />
          </button>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-soft btn-small" onClick={() => setOptions(randomSeeds())}>
          <IconFlip size={16} /> Otros
        </button>
        <button type="button" className="btn btn-soft btn-small" onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
          <IconCamera size={16} /> {upload.isPending ? 'Subiendo…' : 'Usar una foto'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload.mutate(f);
            e.target.value = '';
          }}
        />
      </div>
      {upload.isError && (
        <p className="error-box" role="alert">
          {errorMessage(upload.error)}
        </p>
      )}
      <p className="tiny muted center" style={{ marginTop: 8 }}>
        Las fotos se guardan en privado y se les quitan los datos de ubicación.
      </p>
    </>
  );
}
