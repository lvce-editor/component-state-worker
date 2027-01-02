import type { Test } from '@lvce-editor/test-with-playwright'

interface ComponentInfo {
  readonly editable: boolean
  readonly moduleId: string
  readonly uid: number
}

export const name = 'viewlet.component-state-edit-extension-search'

export const test: Test = async ({ Command, Editor, expect, ExtensionSearch, Locator, Main }) => {
  await ExtensionSearch.open()
  const extensionSearchInput = Locator('.Extensions [name="extensions"]')
  await expect(extensionSearchInput).toBeVisible()
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Developer.openComponentState')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const components = await Command.execute<readonly ComponentInfo[]>('ComponentState.getComponents')
  const component = components.find((item) => item.moduleId === 'Extensions')
  if (!component?.editable) {
    throw new Error(`Expected an editable Extensions component, got ${JSON.stringify(components)}`)
  }

  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- verifies the component state card, menu, or input interaction
  await Locator(`.ComponentStateCard[data-uid="${component.uid}"]`).click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editorView = Locator('.Editor')
  await expect(editorView).toContainText('{')
  const state = await Editor.getTextAsJson<any>()
  await Editor.setJsonAsText({ ...state, inputSource: 2, searchValue: '@disabled' })
  await Main.save()

  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const updatedState = await Command.execute<any>('ComponentState.getState', component.uid)
  if (updatedState.searchValue !== '@disabled') {
    throw new Error(`Expected Extensions search value to update, got ${updatedState.searchValue}`)
  }
  await expect(extensionSearchInput).toHaveValue('@disabled')
}
