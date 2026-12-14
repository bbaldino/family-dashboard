import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { HOLD_MS, HoldButton } from './HoldButton'

function renderButton(onHold = vi.fn(), disabled = false) {
  render(
    <HoldButton
      ariaLabel="Hold to start"
      label="Hold to start"
      onHold={onHold}
      disabled={disabled}
      height={96}
      color="red"
      onColor="white"
    />,
  )
  return { onHold, button: screen.getByRole('button', { name: 'Hold to start' }) }
}

describe('HoldButton', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('acts once the hold lasts the full time', () => {
    const { onHold, button } = renderButton()
    fireEvent.pointerDown(button)
    act(() => vi.advanceTimersByTime(HOLD_MS - 1))
    expect(onHold).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onHold).toHaveBeenCalledOnce()
  })

  it('does nothing on a tap', () => {
    const { onHold, button } = renderButton()
    fireEvent.pointerDown(button)
    fireEvent.pointerUp(button)
    fireEvent.click(button)
    act(() => vi.advanceTimersByTime(HOLD_MS * 2))
    expect(onHold).not.toHaveBeenCalled()
  })

  it('does nothing when the finger slides off before the end', () => {
    const { onHold, button } = renderButton()
    fireEvent.pointerDown(button)
    act(() => vi.advanceTimersByTime(HOLD_MS / 2))
    fireEvent.pointerLeave(button)
    act(() => vi.advanceTimersByTime(HOLD_MS))
    expect(onHold).not.toHaveBeenCalled()
  })

  it('fills while held and empties on release', () => {
    const { button } = renderButton()
    const fill = screen.getByTestId('hold-fill')
    expect(fill.style.clipPath).toBe('inset(0 100% 0 0)')
    fireEvent.pointerDown(button)
    expect(fill.style.clipPath).toBe('inset(0 0 0 0)')
    fireEvent.pointerUp(button)
    expect(fill.style.clipPath).toBe('inset(0 100% 0 0)')
  })

  it('ignores a hold while disabled', () => {
    const { onHold, button } = renderButton(vi.fn(), true)
    fireEvent.pointerDown(button)
    act(() => vi.advanceTimersByTime(HOLD_MS * 2))
    expect(onHold).not.toHaveBeenCalled()
  })
})
