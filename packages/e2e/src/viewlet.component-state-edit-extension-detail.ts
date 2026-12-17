import type { Test } from '@lvce-editor/test-with-playwright'
// eslint-disable-next-line e2e/no-imports -- wait for the live state edit to be applied
import { waitForState } from './_waitForState.ts'

interface ComponentInfo {
  readonly editable: boolean
  readonly moduleId: string
  readonly uid: number
}

export const name = 'viewlet.component-state-edit-extension-detail'

export const test: Test = async ({ Command, Editor, expect, ExtensionDetail, Locator, Main }) => {
  await Command.execute('ExtensionManagement.activateByEvent', 'onLanguage:json')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Layout.handleExtensionsChanged')
  await ExtensionDetail.open('builtin.theme-atom-one-dark')
  const extensionName = Locator('.ExtensionDetailName')
  await expect(extensionName).toBeVisible()
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Developer.openComponentState')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const components = (await Command.execute('ComponentState.getComponents')) as readonly ComponentInfo[]
  const component = components.find((item) => item.moduleId === 'ExtensionDetail')
  if (!component?.editable) {
    throw new Error(`Expected an editable ExtensionDetail component, got ${JSON.stringify(components)}`)
  }

  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- verifies the component state card, menu, or input interaction
  await Locator(`.ComponentStateCard[data-uid="${component.uid}"]`).click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editorView = Locator('.Editor')
  await expect(editorView).toContainText('{')
  const state = await Editor.getTextAsJson()
  await Editor.setJsonAsText({ ...state, name: 'Live State Extension' })
  await waitForState(
    // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
    async () => Command.execute('ComponentState.getState', component.uid),
    (value) => value.name === 'Live State Extension',
    'the live extension name',
  )
  await Main.save()

  await waitForState(
    // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
    async () => Command.execute('ComponentState.getState', component.uid),
    (value) => value.name === 'Live State Extension',
    'the saved extension name',
  )
  await ExtensionDetail.open('builtin.theme-atom-one-dark')
  await expect(extensionName).toContainText('Live State Extension')
}
