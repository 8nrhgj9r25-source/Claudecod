import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MoodMeter } from '../../src/components/MoodMeter';
import type { Level } from '../../src/data/types';

function Harness({ onChange }: { onChange: (l: Level) => void }) {
  const [v, setV] = useState<Level | null>(null);
  return (
    <MoodMeter
      value={v}
      onChange={(l) => {
        setV(l);
        onChange(l);
      }}
    />
  );
}

describe('Medidor «¿Cuánto cariño sientes ahora mismo?»', () => {
  it('cinco caras con los nombres exactos y sin selección al empezar', () => {
    render(<Harness onChange={() => {}} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(5);
    expect(radios.map((r) => r.getAttribute('aria-label')?.split(':')[0])).toEqual(['onlovi', 'poco lovi', 'lovi', 'muy lovi', 'lovisimo']);
    expect(radios.every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(screen.getByRole('radiogroup', { name: '¿Cuánto cariño sientes ahora mismo?' })).toBeInTheDocument();
  });

  it('se maneja con toque y con flechas, Inicio y Fin', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const group = screen.getByRole('radiogroup');
    fireEvent.click(screen.getAllByRole('radio')[2]);
    expect(onChange).toHaveBeenLastCalledWith(3);
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(4);
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(group, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(5);
    fireEvent.keyDown(group, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    const checked = screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true');
    expect(checked).toHaveLength(1);
    expect(checked[0]).toHaveFocus();
  });

  it('desactivado no cambia nada', () => {
    const onChange = vi.fn();
    render(<MoodMeter value={null} onChange={onChange} disabled />);
    fireEvent.click(screen.getAllByRole('radio')[4]);
    fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'End' });
    expect(onChange).not.toHaveBeenCalled();
  });
});
