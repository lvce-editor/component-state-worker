import { beforeEach, expect, jest, test } from '@jest/globals'
import { ViewletCommand } from '@lvce-editor/constants'
import type { ComponentStateViewState } from '../src/parts/ComponentStateViewState/ComponentStateViewState.ts'
import * as ComponentStateViewStates from '../src/parts/ComponentStateViewStates/ComponentStateViewStates.ts'
import { create } from '../src/parts/Create/Create.ts'
import { diff2 } from '../src/parts/Diff2/Diff2.ts'
import { getColumnCount } from '../src/parts/GetColumnCount/GetColumnCount.ts'
import { getComponentStateVirtualDom } from '../src/parts/GetComponentStateVirtualDom/GetComponentStateVirtualDom.ts'
import { handlePointerDown } from '../src/parts/HandlePointerDown/HandlePointerDown.ts'
import { render2 } from '../src/parts/Render2/Render2.ts'
import { renderEventListeners } from '../src/parts/RenderEventListeners/RenderEventListeners.ts'
import { resize } from '../src/parts/Resize/Resize.ts'

jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({
  RendererWorker: {
    getComponents: jest.fn(),
    invoke: jest.fn(),
  },
}))

jest.unstable_mockModule('../src/parts/MenuWorker/MenuWorker.ts', () => ({
  show2: jest.fn(),
}))

// loadContent reads both preferences with one Preferences.getMany request; the other invoke calls answer by method name.
const mockLoadContentInvoke = (components: unknown, preference: unknown, state?: unknown): void => {
  jest.mocked(RendererWorker.invoke).mockImplementation(async (method: unknown, ...args: readonly unknown[]) => {
    if (method === 'ComponentState.getComponents') return components
    if (method === 'Preferences.getMany') return (args[0] as readonly string[]).map(() => preference)
    return state
  })
}

const MenuWorker = await import('../src/parts/MenuWorker/MenuWorker.ts')
const { RendererWorker } = await import('@lvce-editor/rpc-registry')
const { handleContextMenu } = await import('../src/parts/HandleContextMenu/HandleContextMenu.ts')
const { showDom } = await import('../src/parts/ShowDom/ShowDom.ts')
const { showSavedState } = await import('../src/parts/ShowSavedState/ShowSavedState.ts')
const { handleClick } = await import('../src/parts/HandleClick/HandleClick.ts')
const { loadContent } = await import('../src/parts/LoadContent/LoadContent.ts')
const { refresh } = await import('../src/parts/Refresh/Refresh.ts')

beforeEach(() => {
  ComponentStateViewStates.dispose(7)
  jest.resetAllMocks()
})

test('creates, loads, diffs, and renders the component rows', async () => {
  const components = [{ displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 }]
  jest.mocked(RendererWorker.invoke).mockResolvedValue(components)
  create(7, 1, 2, 300, 400)
  const initial = ComponentStateViewStates.get(7).newState
  const loaded = await loadContent(initial)
  ComponentStateViewStates.set(7, initial, loaded, loaded)

  expect(diff2(7)).toStrictEqual([1])
  expect(render2(7, [1])).toStrictEqual([[ViewletCommand.SetDom2, 7, getComponentStateVirtualDom(components, true, 1)]])
  expect(ComponentStateViewStates.get(7).oldState).toBe(loaded)
})

test('hides unavailable components by default', async () => {
  const components = [
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 },
    { displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 10 },
    { displayName: 'Secrets', domAvailable: false, editable: false, moduleId: 'Secrets', savedStateAvailable: true, uid: 11 },
  ]
  mockLoadContentInvoke(components, false)
  create(7, 1, 2, 300, 400)
  const initial = ComponentStateViewStates.get(7).newState

  await expect(loadContent(initial)).resolves.toMatchObject({ components: [components[0], components[2]], loaded: true })
  expect(RendererWorker.invoke).toHaveBeenCalledWith('Preferences.getMany', [
    'componentStateView.showUnavailableComponents',
    'componentStateView.showStateSize',
  ])
  expect(RendererWorker.invoke).toHaveBeenCalledTimes(2)
})

test('shows unavailable components when configured', async () => {
  const components = [
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 },
    { displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 10 },
  ]
  mockLoadContentInvoke(components, true)
  create(7, 1, 2, 300, 400)
  const initial = ComponentStateViewStates.get(7).newState

  await expect(loadContent(initial)).resolves.toMatchObject({ components, loaded: true })
})

test('loads component state sizes only when configured', async () => {
  const components = [
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 },
    { displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 10 },
  ]
  const state = { focusedIndex: 2, uid: 9 }
  mockLoadContentInvoke(components, true, state)
  create(7, 1, 2, 300, 400)
  const initial = ComponentStateViewStates.get(7).newState

  await expect(loadContent(initial)).resolves.toMatchObject({
    components: [{ ...components[0], stateSize: JSON.stringify(state).length }, components[1]],
    loaded: true,
  })
  expect(RendererWorker.invoke).toHaveBeenNthCalledWith(1, 'ComponentState.getComponents', 7)
  expect(RendererWorker.invoke).toHaveBeenNthCalledWith(3, 'ComponentState.getState', 9)
})

test('keeps components usable when loading a component state size fails', async () => {
  const components = [
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 },
    { displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 10 },
  ]
  jest
    .mocked(RendererWorker.invoke)
    .mockResolvedValueOnce(components)
    .mockResolvedValueOnce([true, true])
    .mockRejectedValueOnce(new Error('state unavailable'))
  create(7, 1, 2, 300, 400)
  const initial = ComponentStateViewStates.get(7).newState

  await expect(loadContent(initial)).resolves.toMatchObject({ components, loaded: true })
  expect(RendererWorker.invoke).toHaveBeenCalledTimes(3)
})

test('refreshes component state sizes once for the refreshed component list', async () => {
  const components = [{ displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 }]
  const state = { focusedIndex: 2, uid: 9 }
  jest
    .mocked(RendererWorker.invoke)
    .mockResolvedValueOnce(components)
    .mockResolvedValueOnce([false, true])
    .mockResolvedValueOnce(state)
    .mockResolvedValueOnce(components)
    .mockResolvedValueOnce([false, true])
    .mockResolvedValueOnce(state)
  create(7, 1, 2, 300, 400)
  const initial = ComponentStateViewStates.get(7).newState

  const loaded = await loadContent(initial)
  await expect(refresh(loaded)).resolves.toMatchObject({ components: [{ ...components[0], stateSize: JSON.stringify(state).length }] })
  expect(RendererWorker.invoke).toHaveBeenNthCalledWith(3, 'ComponentState.getState', 9)
  expect(RendererWorker.invoke).toHaveBeenNthCalledWith(6, 'ComponentState.getState', 9)
})

test('refreshes the live component list', async () => {
  const initialComponents = [{ displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 9 }]
  const refreshedComponents = [...initialComponents, { displayName: 'Search', domAvailable: true, editable: true, moduleId: 'Search', uid: 10 }]
  mockLoadContentInvoke(refreshedComponents, false)
  create(7, 1, 2, 300, 400)
  const initial = {
    ...ComponentStateViewStates.get(7).newState,
    components: initialComponents,
    loaded: true,
  }

  await expect(refresh(initial)).resolves.toMatchObject({ components: refreshedComponents, loaded: true })
  expect(RendererWorker.invoke).toHaveBeenCalledTimes(2)
})

test('returns no diff or render commands for unchanged state', () => {
  create(7, 0, 0, 100, 100)

  expect(diff2(7)).toStrictEqual([])
  expect(render2(7, [])).toStrictEqual([])
})

test('opens the selected component state uri', async () => {
  const invoke = jest.mocked(RendererWorker.invoke).mockResolvedValue(undefined)
  create(7, 0, 0, 100, 100)
  const state = {
    ...ComponentStateViewStates.get(7).newState,
    components: [{ displayName: 'Explorer', domAvailable: false, editable: true, moduleId: 'Explorer', uid: 42 }],
  }

  await expect(handleClick(state, '42')).resolves.toBe(state)
  expect(invoke).toHaveBeenCalledWith('Application.executeForView', 7, 'Main.openUri', 'live-component-state:///42.json')
})

test('resizes the view', () => {
  create(7, 0, 0, 100, 100)
  const state = ComponentStateViewStates.get(7).newState

  expect(resize(state, { height: 240, width: 320, x: 3, y: 4 })).toMatchObject({ height: 240, width: 320, x: 3, y: 4 })
})

test('calculates the responsive column count from the view width', () => {
  expect(getColumnCount(0)).toBe(1)
  expect(getColumnCount(399)).toBe(1)
  expect(getColumnCount(400)).toBe(2)
  expect(getColumnCount(588)).toBe(3)
})

test.each([
  [0, 1],
  [399, 1],
  [400, 2],
  [588, 3],
])('stores %i width as %i columns on creation', (width, columnCount) => {
  create(7, 0, 0, width, 100)
  expect(ComponentStateViewStates.get(7).newState.columnCount).toBe(columnCount)
})

test('rerenders only when resizing changes the column count', () => {
  create(7, 0, 0, 399, 100)
  const state = ComponentStateViewStates.get(7).newState
  const sameColumnCount = resize(state, { height: 100, width: 380, x: 0, y: 0 })
  expect(sameColumnCount.columnCount).toBe(1)
  ComponentStateViewStates.set(7, state, sameColumnCount, sameColumnCount)
  expect(diff2(7)).toStrictEqual([])

  const twoColumns = resize(state, { height: 100, width: 400, x: 0, y: 0 })
  expect(twoColumns.columnCount).toBe(2)
  ComponentStateViewStates.set(7, state, twoColumns, twoColumns)
  expect(diff2(7)).toStrictEqual([1])
})

test('renders editable and unavailable component cards', () => {
  const components = [
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 1 },
    { displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 2 },
  ]
  const dom = getComponentStateVirtualDom(components, true, 2)

  expect(dom).toContainEqual(expect.objectContaining({ childCount: 1, className: 'ComponentStateRows' }))
  expect(dom).toContainEqual(expect.objectContaining({ childCount: 2, className: 'ComponentStateRow' }))
  expect(dom).toContainEqual(
    expect.objectContaining({ 'data-uid': '1', disabled: false, draggable: true, onContextMenu: 3, onDragStart: 5, onPointerDown: 4 }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ 'data-uid': '2', disabled: true, draggable: false }))
  expect(renderEventListeners()).toStrictEqual([
    {
      name: 1,
      params: ['handleClick', 'event.currentTarget.dataset.uid'],
      preventDefault: true,
    },
    {
      name: 2,
      params: ['refresh'],
      preventDefault: true,
    },
    {
      name: 3,
      params: ['handleContextMenu', 'event.currentTarget.dataset.uid', 'event.clientX', 'event.clientY'],
      preventDefault: true,
    },
    {
      name: 4,
      params: ['handlePointerDown', 'event.button', 'event.currentTarget.dataset.uid'],
    },
    {
      name: 5,
      params: [],
    },
  ])
})

test('renders a component state size next to the uid', () => {
  const stateSize = JSON.stringify({ focusedIndex: 2, uid: 1 }).length
  const dom = getComponentStateVirtualDom(
    [{ displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', stateSize, uid: 1 }],
    true,
    1,
  )

  const uidNodeIndex = dom.findIndex((node) => node.className === 'ComponentStateCardUid')
  expect(dom[uidNodeIndex + 1]).toMatchObject({ text: `uid 1 (${stateSize} bytes)` })
})

test('renders distinct extension display names and falls back to module ids', () => {
  const components = [
    { displayName: 'Hetzner (extension)', domAvailable: true, editable: true, moduleId: 'ExtensionView', uid: 1 },
    { displayName: 'Notes (extension)', domAvailable: true, editable: true, moduleId: 'ExtensionView', uid: 2 },
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 3 },
    { displayName: '', domAvailable: true, editable: false, moduleId: 'Editor', uid: 4 },
  ]
  const dom = getComponentStateVirtualDom(components, true, 2)
  const titles = dom.flatMap((node, index) => (node.className === 'ComponentStateCardTitle' ? [dom[index + 1].text] : []))

  expect(titles).toStrictEqual(['Hetzner (extension)', 'Notes (extension)', 'Explorer', 'Editor'])
  expect(dom).toContainEqual(expect.objectContaining({ 'data-uid': '1', disabled: false }))
  expect(dom).toContainEqual(expect.objectContaining({ 'data-uid': '2', disabled: false }))
})

test('renders a refresh action button', () => {
  const dom = getComponentStateVirtualDom([], true, 1)

  expect(dom).toContainEqual(expect.objectContaining({ ariaLabel: 'Refresh', className: 'IconButton', onClick: 2, title: 'Refresh' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'MaskIcon MaskIconRefresh' }))
})

test('renders the loading state before components are available', () => {
  const dom = getComponentStateVirtualDom([], false, 1)

  expect(dom).toContainEqual(expect.objectContaining({ text: 'Loading live components…' }))
})

test('splits component cards into rows for the column count', () => {
  const components = [
    { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 1 },
    { displayName: 'Editor', domAvailable: true, editable: true, moduleId: 'Editor', uid: 2 },
    { displayName: 'Source Control', domAvailable: true, editable: true, moduleId: 'Source Control', uid: 3 },
  ]

  const dom = getComponentStateVirtualDom(components, true, 2)

  expect(dom.filter((node) => node.className === 'ComponentStateRow')).toStrictEqual([
    expect.objectContaining({ childCount: 2 }),
    expect.objectContaining({ childCount: 1 }),
  ])
})

test('opens a context menu for the right-clicked component without opening its state', async () => {
  create(7, 0, 0, 100, 100)
  const state = {
    ...ComponentStateViewStates.get(7).newState,
    components: [{ displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 0.25 }],
  }
  await expect(handleContextMenu(state, '0.25', 120, 240)).resolves.toBe(state)
  expect(RendererWorker.invoke).not.toHaveBeenCalled()
  expect(MenuWorker.show2).toHaveBeenCalledTimes(1)
  expect(MenuWorker.show2).toHaveBeenCalledWith(7, 34, 120, 240, {
    componentUid: 0.25,
    domAvailable: true,
    heapSnapshotAvailable: false,
    savedStateAvailable: false,
  })
})

test('ignores unavailable or unknown context-menu targets', async () => {
  create(7, 0, 0, 100, 100)
  const state = {
    ...ComponentStateViewStates.get(7).newState,
    components: [{ displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 9 }],
  }
  await expect(handleContextMenu(state, '9', 0, 0)).resolves.toBe(state)
  await expect(handleContextMenu(state, '10', 0, 0)).resolves.toBe(state)
  expect(MenuWorker.show2).not.toHaveBeenCalled()
  expect(RendererWorker.invoke).not.toHaveBeenCalled()
})

test('opens the context menu for saved-state-only components', async () => {
  create(7, 0, 0, 100, 100)
  const state = {
    ...ComponentStateViewStates.get(7).newState,
    components: [{ displayName: 'Editor', domAvailable: false, editable: false, moduleId: 'Editor', savedStateAvailable: true, uid: 9 }],
  }
  await expect(handleContextMenu(state, '9', 0, 0)).resolves.toBe(state)
  expect(MenuWorker.show2).toHaveBeenCalledWith(7, 34, 0, 0, {
    componentUid: 9,
    domAvailable: false,
    heapSnapshotAvailable: false,
    savedStateAvailable: true,
  })
})

test('opens the selected component DOM uri', async () => {
  create(7, 0, 0, 100, 100)
  const state = ComponentStateViewStates.get(7).newState
  await expect(showDom(state, 0.25)).resolves.toBe(state)
  expect(RendererWorker.invoke).toHaveBeenCalledWith('Application.executeForView', 7, 'Main.openUri', 'live-component-state:///dom/0.25.json')
})

test('opens the selected saved-state uri', async () => {
  create(7, 0, 0, 100, 100)
  const state = ComponentStateViewStates.get(7).newState
  await expect(showSavedState(state, 0.25)).resolves.toBe(state)
  expect(RendererWorker.invoke).toHaveBeenCalledWith('Application.executeForView', 7, 'Main.openUri', 'live-component-state:///saved/0.25.json')
})

test('prepares the pointed component URI without opening or rerendering the cards', () => {
  create(7, 0, 0, 100, 100)
  const initial = {
    ...ComponentStateViewStates.get(7).newState,
    components: [
      { displayName: 'Explorer', domAvailable: true, editable: true, moduleId: 'Explorer', uid: 0.25 },
      { displayName: 'Search', domAvailable: true, editable: true, moduleId: 'Search', uid: 42 },
    ],
  }
  let state: ComponentStateViewState = initial
  for (const uid of ['0.25', '42', '0.25']) {
    const next = handlePointerDown(state, 0, uid)
    ComponentStateViewStates.set(7, state, next, next)
    expect(diff2(7)).toStrictEqual([2])
    expect(render2(7, [2])).toStrictEqual([
      [
        'Viewlet.setDragData',
        7,
        {
          items: [
            { data: `live-component-state:///${uid}.json`, type: 'text/uri-list' },
            { data: `live-component-state:///${uid}.json`, type: 'text/plain' },
          ],
        },
      ],
    ])
    state = next
  }
  expect(RendererWorker.invoke).not.toHaveBeenCalled()
})

test('ignores secondary pointer buttons and clears drag data for unavailable or unknown components', () => {
  create(7, 0, 0, 100, 100)
  const state = {
    ...ComponentStateViewStates.get(7).newState,
    components: [{ displayName: 'Editor', domAvailable: true, editable: false, moduleId: 'Editor', uid: 9 }],
    dragUri: 'live-component-state:///42.json',
  }
  expect(handlePointerDown(state, 2, '9')).toBe(state)
  for (const uid of ['9', '10']) {
    const next = handlePointerDown(state, 0, uid)
    ComponentStateViewStates.set(7, state, next, next)
    expect(diff2(7)).toStrictEqual([2])
    expect(render2(7, [2])).toStrictEqual([['Viewlet.setDragData', 7, { items: [] }]])
  }
})

test('keeps requests from two component inspectors tied to their own view', async () => {
  jest.mocked(RendererWorker.invoke).mockResolvedValue([
    { displayName: 'Main', editable: true, moduleId: 'Main', uid: 101 },
    { displayName: 'Main', editable: true, moduleId: 'Main', uid: 201 },
  ])
  for (const uid of [100, 200, 100]) {
    create(uid, 0, 0, 100, 100)
    const state = ComponentStateViewStates.get(uid).newState
    const loadedState = await loadContent(state)
    expect(RendererWorker.invoke).toHaveBeenCalledWith('ComponentState.getComponents', uid)
    await handleClick(loadedState, String(uid + 1))
    expect(RendererWorker.invoke).toHaveBeenLastCalledWith(
      'Application.executeForView',
      uid,
      'Main.openUri',
      `live-component-state:///${uid + 1}.json`,
    )
    await showDom(loadedState, uid + 1)
    expect(RendererWorker.invoke).toHaveBeenLastCalledWith(
      'Application.executeForView',
      uid,
      'Main.openUri',
      `live-component-state:///dom/${uid + 1}.json`,
    )
    ComponentStateViewStates.dispose(uid)
  }
})
