import { expect, test } from '@jest/globals'
import { getMenuEntries } from '../src/parts/GetMenuEntries/GetMenuEntries.ts'
import { getMenuEntryIds } from '../src/parts/GetMenuEntryIds/GetMenuEntryIds.ts'

test('offers Show Dom for the component passed by the card', () => {
  expect(getMenuEntryIds()).toStrictEqual([34])
  expect(getMenuEntries(7, { componentUid: 0.25 })).toStrictEqual([
    { args: [0.25], command: 'ComponentState.copyState', flags: 0, id: 'copyState', label: 'Copy State as JSON' },
    { args: [0.25], command: 'ComponentState.showSavedState', flags: 5, id: 'showSavedState', label: 'Show Saved State' },
    { args: [0.25], command: 'ComponentState.showDom', flags: 0, id: 'showDom', label: 'Show Dom' },
    { args: [0.25], command: 'ComponentState.showHeapSnapshot', flags: 5, id: 'showHeapSnapshot', label: 'Show Heap Snapshot' },
  ])
})

test('disables DOM inspection for components without a DOM API', () => {
  expect(getMenuEntries(7, { componentUid: 9, domAvailable: false })[2]).toStrictEqual(expect.objectContaining({ flags: 5, label: 'Show Dom' }))
})

test('enables heap snapshots when Electron provides worker inspection', () => {
  expect(getMenuEntries(7, { componentUid: 9, heapSnapshotAvailable: true })[3]).toStrictEqual(expect.objectContaining({ args: [9], flags: 0 }))
})

test('enables saved-state inspection only when the component exposes saveState', () => {
  expect(getMenuEntries(7, { componentUid: 9, savedStateAvailable: true })[1]).toStrictEqual(
    expect.objectContaining({ args: [9], flags: 0, label: 'Show Saved State' }),
  )
})
