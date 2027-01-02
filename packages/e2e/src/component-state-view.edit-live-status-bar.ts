import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'component-state-view.edit-live-status-bar'

export const test: Test = async ({ Command, ComponentState, Developer, Editor, expect, Locator, Settings }) => {
  await Command.execute('ExtensionManagement.activateByEvent', 'onLanguage:json')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Layout.handleExtensionsChanged')
  await Settings.update({ 'editor.fontFamily': 'monospace' })
  const statusBar = Locator('.StatusBar')
  await expect(statusBar).toBeVisible()
  await Developer.openComponentState()
  const componentView = Locator('.ComponentStateView')
  await expect(componentView).toBeVisible()
  const components = await ComponentState.getComponents()
  const component = components.find((item) => item.moduleId === 'StatusBar')
  if (!component?.editable) {
    throw new Error(`Expected an editable StatusBar component, got ${JSON.stringify(components)}`)
  }
  const card = Locator(`.ComponentStateCard[data-uid="${component.uid}"]`)
  await expect(card).toBeVisible()
  const cardTitle = card.locator('.ComponentStateCardTitle')
  await expect(cardTitle).toHaveText('StatusBar')
  const cardStatus = card.locator('.ComponentStateCardStatus')
  await expect(cardStatus).toHaveText('Open JSON state')
  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- the card click and its live editor subscription are the behavior under test
  await card.click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editor = Locator('.Editor')
  await expect(editor).toBeVisible()
  const state = await Editor.getTextAsJson<any>()
  const { uid } = state
  if (uid !== component.uid) {
    throw new Error(`Expected StatusBar state uid ${component.uid}, got ${uid}`)
  }
  const statusBarItemsLeft = [
    {
      ariaLabel: 'Live status label',
      elements: [{ type: 'text', value: 'Live status label' }],
      name: 'component.state.test',
      tooltip: 'Live status label',
    },
  ]
  await Editor.setJsonAsText({ ...state, statusBarItemsLeft })
  const item = Locator('.StatusBarItem[name="component.state.test"]')
  await expect(item).toHaveText('Live status label')
}
