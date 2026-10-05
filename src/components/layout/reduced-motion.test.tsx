import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from './app-shell'
import { Reveal } from './reveal'

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, useReducedMotion: () => true }
})

describe('with reduced motion turned on', () => {
  it('pages and scroll reveals appear without animating', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Reveal delay={0.2}><p>calm content</p></Reveal>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    const content = screen.getByText('calm content')
    expect(content.closest('[style]')?.getAttribute('style') ?? '').not.toContain('translateY(28px)')
  })
})
