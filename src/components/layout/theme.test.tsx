import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from './theme-toggle'
import { useThemeStore } from '@/store/theme-store'

afterEach(() => {
  act(() => useThemeStore.getState().setTheme('light'))
  vi.restoreAllMocks()
})

describe('theme store', () => {
  it('switches the page theme and remembers it', () => {
    act(() => useThemeStore.getState().setTheme('dark'))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    act(() => useThemeStore.getState().toggle())
    expect(useThemeStore.getState().theme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('still switches when the browser blocks storage', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    act(() => useThemeStore.getState().setTheme('dark'))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('starts from the theme the page was opened with', async () => {
    document.documentElement.dataset.theme = 'dark'
    vi.resetModules()
    const fresh = await import('@/store/theme-store')
    expect(fresh.useThemeStore.getState().theme).toBe('dark')
    document.documentElement.dataset.theme = 'light'
  })
})

describe('ThemeToggle', () => {
  it('names the other theme and switches to it', () => {
    render(<ThemeToggle />)
    const button = screen.getByLabelText('Switch to the dark night glass')
    expect(screen.getByText('Toy world')).toBeTruthy()
    fireEvent.click(button)
    expect(screen.getByText('Night glass')).toBeTruthy()
    expect(screen.getByLabelText('Switch to the light toy world')).toBeTruthy()
  })
})
