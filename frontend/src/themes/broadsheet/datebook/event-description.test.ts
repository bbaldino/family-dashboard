import { describe, expect, it } from 'vitest'
import { descriptionText } from './event-description'

describe('descriptionText', () => {
  it('keeps a plain description as written, line breaks included', () => {
    expect(descriptionText('Bring the cleats.\nField 3')).toBe('Bring the cleats.\nField 3')
  })

  it('turns Google’s HTML into text, breaking lines where the markup did', () => {
    expect(
      descriptionText(
        '<b>Bring</b> the cleats.<br>Field 3<p>Parking &amp; drop-off</p><ul><li>One</li><li>Two</li></ul>',
      ),
    ).toBe('Bring the cleats.\nField 3\nParking & drop-off\nOne\nTwo')
  })

  it('never runs anything in the markup', () => {
    expect(
      descriptionText('<img src=x onerror="window.__ran=1">Hi<script>window.__ran=1</script>'),
    ).toBe('Hi')
    expect((window as unknown as { __ran?: number }).__ran).toBeUndefined()
  })

  it('trims, and squeezes runs of blank lines down to one', () => {
    expect(descriptionText('  \n\nOne\n\n\n\nTwo  \n ')).toBe('One\n\nTwo')
  })

  it('is null when there is nothing to show', () => {
    expect(descriptionText(undefined)).toBeNull()
    expect(descriptionText('')).toBeNull()
    expect(descriptionText(' <br> ')).toBeNull()
  })
})
