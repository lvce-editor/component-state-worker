import type { Test } from '@lvce-editor/test-with-playwright'

interface ComponentInfo {
  readonly editable: boolean
  readonly moduleId: string
  readonly uid: number
}

export const name = 'viewlet.component-state-edit-source-control'

export const test: Test = async ({ ActivityBar, Command, Editor, expect, Extension, FileSystem, Locator, Main, SideBar, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file.txt`, 'content')
  const extensionUri = new URL('../fixtures/sample.source-control-save-badge', import.meta.url).href
  await using _extension = await Extension.addWebExtension(extensionUri)
  await Workspace.setUri(tmpDir)
  await Extension.enableWorkspace('sample.source-control-save-badge')
  await ActivityBar.handleExtensionsChanged()
  const activationResult = await Command.execute<any>('ExtensionManagement.activateByEvent', 'onSourceControl:memfs', '', 0)
  if (activationResult.error) {
    throw activationResult.error
  }
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Layout.handleExtensionsChanged')
  await SideBar.open('Source Control')
  const sourceControlInput = Locator('.SideBar textarea[name="SourceControlInput"]')
  await expect(sourceControlInput).toBeVisible()
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Developer.openComponentState')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const components = await Command.execute<readonly ComponentInfo[]>('ComponentState.getComponents')
  const component = components.find((item) => item.moduleId === 'Source Control')
  if (!component?.editable) {
    throw new Error(`Expected an editable Source Control component, got ${JSON.stringify(components)}`)
  }

  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- verifies the component state card, menu, or input interaction
  await Locator(`.ComponentStateCard[data-uid="${component.uid}"]`).click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editorView = Locator('.Editor')
  await expect(editorView).toContainText('{')
  const state = await Editor.getTextAsJson<any>()
  await Editor.setJsonAsText({ ...state, inputSource: 2, inputValue: 'live state commit' })
  await expect(sourceControlInput).toHaveValue('live state commit')
  await Main.save()

  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const updatedState = await Command.execute<any>('ComponentState.getState', component.uid)
  if (updatedState.inputValue !== 'live state commit') {
    throw new Error(`Expected Source Control input value to update, got ${updatedState.inputValue}`)
  }
  await expect(sourceControlInput).toHaveValue('live state commit')
}
