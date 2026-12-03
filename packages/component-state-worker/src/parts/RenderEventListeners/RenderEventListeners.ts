import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'

export interface RenderedEventListener {
  readonly name: number
  readonly params: readonly string[]
  readonly preventDefault?: boolean
}

export const renderEventListeners = (): readonly RenderedEventListener[] => [
  {
    name: DomEventListenerFunctions.HandleClick,
    params: ['handleClick', 'event.currentTarget.dataset.uid'],
    preventDefault: true,
  },
  {
    name: DomEventListenerFunctions.HandleRefresh,
    params: ['refresh'],
    preventDefault: true,
  },
  {
    name: DomEventListenerFunctions.HandleContextMenu,
    params: ['handleContextMenu', 'event.currentTarget.dataset.uid', 'event.clientX', 'event.clientY'],
    preventDefault: true,
  },
  {
    name: DomEventListenerFunctions.HandlePointerDown,
    params: ['handlePointerDown', 'event.button', 'event.currentTarget.dataset.uid'],
  },
  {
    name: DomEventListenerFunctions.HandleDragStart,
    params: [],
  },
]
