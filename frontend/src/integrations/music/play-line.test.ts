import { describe, expect, it, vi } from 'vitest'
import { createPlayLine } from './play-line'

/** A `send` whose calls each stay open until released, in order. */
function heldSend() {
  const sent: string[] = []
  const releases: (() => void)[] = []
  const send = vi.fn(
    (item: string) =>
      new Promise<void>((resolve) => {
        sent.push(item)
        releases.push(resolve)
      }),
  )
  const releaseNext = async () => {
    releases.shift()?.()
    // Let the line's loop pick up whatever is waiting.
    await new Promise((r) => setTimeout(r, 0))
  }
  return { send, sent, releaseNext }
}

describe('createPlayLine', () => {
  it('sends a lone pick at once', () => {
    const { send, sent } = heldSend()
    const line = createPlayLine(send, () => {})
    void line.submit('a', true)
    expect(sent).toEqual(['a'])
  })

  it('sends only the newest of the picks made while one is in flight', async () => {
    const { send, sent, releaseNext } = heldSend()
    const line = createPlayLine(send, () => {})
    void line.submit('a', true)
    void line.submit('b', true)
    void line.submit('c', true)
    void line.submit('d', true)
    expect(sent).toEqual(['a'])

    await releaseNext()
    expect(sent).toEqual(['a', 'd'])
    await releaseNext()
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('keeps every enqueue, in order, but a later pick drops them all', async () => {
    const { send, sent, releaseNext } = heldSend()
    const line = createPlayLine(send, () => {})
    void line.submit('pick', true)
    void line.submit('add-1', false)
    void line.submit('add-2', false)
    await releaseNext()
    await releaseNext()
    await releaseNext()
    expect(sent).toEqual(['pick', 'add-1', 'add-2'])

    void line.submit('pick-2', true)
    void line.submit('add-3', false)
    void line.submit('pick-3', true)
    await releaseNext()
    expect(sent.slice(3)).toEqual(['pick-2', 'pick-3'])
  })

  it('settles a dropped pick at once, and a sent one when its request does', async () => {
    const { send, releaseNext } = heldSend()
    const line = createPlayLine(send, () => {})
    const settled: string[] = []
    void line.submit('a', true).then(() => settled.push('a'))
    void line.submit('b', true).then(() => settled.push('b'))
    void line.submit('c', true).then(() => settled.push('c'))
    await new Promise((r) => setTimeout(r, 0))
    expect(settled).toEqual(['b'])

    await releaseNext()
    expect(settled).toEqual(['b', 'a'])
    await releaseNext()
    expect(settled).toEqual(['b', 'a', 'c'])
  })

  it('reports idle only once nothing is left to send', async () => {
    const { send, releaseNext } = heldSend()
    const onIdle = vi.fn()
    const line = createPlayLine(send, onIdle)
    void line.submit('a', true)
    void line.submit('b', true)
    await releaseNext()
    expect(onIdle).not.toHaveBeenCalled()
    await releaseNext()
    expect(onIdle).toHaveBeenCalledTimes(1)

    // And the line is ready to send at once again.
    void line.submit('c', true)
    expect(send).toHaveBeenLastCalledWith('c')
  })
})
