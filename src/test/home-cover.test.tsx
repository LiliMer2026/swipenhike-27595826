import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeCover } from '@/components/home-cover';

const route = vi.hoisted(() => ({ pathname: '/', hash: '' }));
vi.mock('@tanstack/react-router', () => ({ useLocation: () => route, useHydrated: () => true }));
afterEach(cleanup);
beforeEach(() => { route.pathname = '/'; route.hash = ''; });

describe('Bienvenida solo al aterrizar en la app', () => {
  it('aparece al entrar directamente en Descubrir', () => {
    render(<HomeCover/>);
    expect(screen.getByRole('dialog', { name: 'Portada de Swipe & Hike' })).toBeVisible();
  });
  it('no aparece al llegar a Descubrir desde otra pantalla', () => {
    route.pathname = '/mis-planes';
    const view = render(<HomeCover/>);
    route.pathname = '/';
    view.rerender(<HomeCover/>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('no reaparece si se abandona la portada y se vuelve', () => {
    const view = render(<HomeCover/>);
    route.pathname = '/mis-planes';
    view.rerender(<HomeCover/>);
    route.pathname = '/';
    view.rerender(<HomeCover/>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('no reaparece después de saltarla y navegar', () => {
    const view = render(<HomeCover/>);
    fireEvent.click(screen.getByRole('button', { name: 'Saltar' }));
    fireEvent.animationEnd(screen.getByRole('dialog'));
    route.pathname = '/mis-planes';
    view.rerender(<HomeCover/>);
    route.pathname = '/';
    view.rerender(<HomeCover/>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it.each(['resume', 'plan=123'])('no aparece al regresar desde acceso con %s', hash => {
    route.hash = hash;
    const view = render(<HomeCover/>);
    route.hash = '';
    view.rerender(<HomeCover/>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});