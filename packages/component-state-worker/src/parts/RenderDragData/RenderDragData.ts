import type { ComponentStateViewState } from '../ComponentStateViewState/ComponentStateViewState.ts'
import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'

export const renderDragData = (newState: ComponentStateViewState): RenderCommand => {
  const { dragUri, uid } = newState
  const items = dragUri
    ? [
        { data: dragUri, type: 'text/uri-list' },
        { data: dragUri, type: 'text/plain' },
      ]
    : []
  return ['Viewlet.setDragData', uid, { items }]
}
