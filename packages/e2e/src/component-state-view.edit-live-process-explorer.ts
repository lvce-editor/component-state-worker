import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'component-state-view.edit-live-process-explorer'

export const test: Test = async ({ Command, ComponentState, Developer, Editor, expect, Locator, Settings }) => {
  await Settings.update({ 'editor.fontFamily': 'monospace' })
  await Developer.openProcessExplorer()
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('ProcessExplorer.setUpdateInterval', 0)
  const processExplorer = Locator('.ProcessExplorer')
  await expect(processExplorer).toBeVisible()
  await Developer.openComponentState()
  const componentView = Locator('.ComponentStateView')
  await expect(componentView).toBeVisible()
  const components = await ComponentState.getComponents()
  const component = components.find((item) => item.moduleId === 'ProcessExplorer')
  if (!component?.editable) {
    throw new Error(`Expected an editable ProcessExplorer component, got ${JSON.stringify(components)}`)
  }
  const card = Locator(`.ComponentStateCard[data-uid="${component.uid}"]`)
  await expect(card).toBeVisible()
  const cardTitle = card.locator('.ComponentStateCardTitle')
  await expect(cardTitle).toHaveText('ProcessExplorer')
  const cardStatus = card.locator('.ComponentStateCardStatus')
  await expect(cardStatus).toHaveText('Open JSON state')
  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- the card click and its live editor subscription are the behavior under test
  await card.click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editor = Locator('.Editor')
  await expect(editor).toBeVisible()
  const state = await Editor.getTextAsJson()
  const { uid } = state
  if (uid !== component.uid) {
    throw new Error(`Expected ProcessExplorer state uid ${component.uid}, got ${uid}`)
  }
  await Editor.setJsonAsText({ ...state, errorMessage: 'Live State Error' })

  await Developer.openProcessExplorer()
  const errorMessage = Locator('.ProcessExplorerError')
  await expect(errorMessage).toContainText('Live State Error')

  const updatedState = await ComponentState.getState<{ readonly errorMessage: string }>(component.uid)
  if (updatedState.errorMessage !== 'Live State Error') {
    throw new Error(`Expected ProcessExplorer error message to update, got ${updatedState.errorMessage}`)
  }
}
