import type { Test } from '@lvce-editor/test-with-playwright'

interface ComponentInfo {
  readonly editable: boolean
  readonly moduleId: string
  readonly uid: number
}

export const name = 'viewlet.component-state-edit-layout'

export const test: Test = async ({ Command, Editor, expect, Locator, Main }) => {
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Developer.openComponentState')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const components = await Command.execute<readonly ComponentInfo[]>('ComponentState.getComponents')
  const component = components.find((item) => item.moduleId === 'Layout')
  if (!component?.editable) {
    throw new Error(`Expected an editable Layout component, got ${JSON.stringify(components)}`)
  }

  const card = Locator(`.ComponentStateCard[data-uid="${component.uid}"]`)
  await expect(card).toBeVisible()
  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- verifies the component state card, menu, or input interaction
  await card.click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editorView = Locator('.Editor')
  await expect(editorView).toContainText('{')
  const statusBar = Locator('.StatusBar')
  await expect(statusBar).toBeVisible()
  const state = await Editor.getTextAsJson<any>()
  await Editor.setJsonAsText({ ...state, sideBarWidth: 320, statusBarVisible: false })
  await Main.save()

  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  const updatedState = await Command.execute<any>('ComponentState.getState', component.uid)
  if (updatedState.sideBarWidth !== 320 || updatedState.statusBarVisible !== false) {
    throw new Error('Expected Layout state edits to update sidebar width and status bar visibility')
  }
  const primarySideBar = Locator('.SideBar:not(.SecondarySideBar)')
  await expect(primarySideBar).toHaveCSS('width', '320px')
  await expect(statusBar).toBeHidden()
}
