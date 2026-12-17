import { RendererProcess } from '@lvce-editor/rpc-registry'
import type { ComponentStateViewState } from '../ComponentStateViewState/ComponentStateViewState.ts'
import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import * as States from '../ComponentStateViewStates/ComponentStateViewStates.ts'

export const queueRender = (
  uid: number,
  commands: readonly RenderCommand[],
  oldState: ComponentStateViewState,
  renderedState: ComponentStateViewState,
): readonly RenderCommand[] | Promise<readonly RenderCommand[]> => {
  States.set(uid, renderedState, renderedState)
  if (!RendererProcess.isConnected() || commands.length === 0) {
    return commands
  }
  return queueDirect(uid, commands, oldState, renderedState)
}

const isWorkerCommand = (command: RenderCommand): boolean =>
  ['Viewlet.setFocusContext', 'Viewlet.setAdditionalFocus', 'Viewlet.unsetAdditionalFocus'].includes(command[0])

const queueDirect = async (
  uid: number,
  commands: readonly RenderCommand[],
  oldState: ComponentStateViewState,
  renderedState: ComponentStateViewState,
): Promise<readonly RenderCommand[]> => {
  const workerCommands = commands.filter(isWorkerCommand)
  const processCommands = commands.filter((command) => !isWorkerCommand(command))
  try {
    const transactionId = await RendererProcess.invoke('Viewlet.queueCommands', uid, [...processCommands, ['Viewlet.setUid', uid, uid]])
    return [...workerCommands, ['Viewlet.commitPending', uid, transactionId]]
  } catch (error) {
    const current = States.get(uid)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- the view can be disposed while Viewlet.queueCommands is pending, so get() can return undefined here
    if (current?.oldState === renderedState) {
      States.set(uid, oldState, current.newState, current.scheduledState)
    }
    throw error
  }
}
