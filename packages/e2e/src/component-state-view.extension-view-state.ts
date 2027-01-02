import type { Test } from '@lvce-editor/test-with-playwright'

interface ExtensionViewState {
  readonly count: number
  readonly uid: number
}

export const name = 'component-state-view.extension-view-state'

// Requires lvce-editor with @lvce-editor/extension-management-worker >= 4.71.0.
export const skip = 1

export const test: Test = async ({ ActivityBar, ComponentState, Developer, Editor, expect, Extension, Locator }) => {
  const uri = import.meta.resolve('../fixtures/sample.stateful-extension-view')
  await using _extension = await Extension.addWebExtension(uri)
  await ActivityBar.toggleActivityBarItem('sample.views.stateful')

  const extensionViewContent = Locator('.ExtensionView', { hasText: 'Extension count:' })
  await expect(extensionViewContent).toHaveText('Extension count: 1')

  const components = await ComponentState.getComponents()
  const extensionView = components.find((component) => component.moduleId === 'ExtensionView' && component.editable)
  if (!extensionView) {
    throw new Error(`Expected an editable extension view component, got ${JSON.stringify(components)}`)
  }

  await Developer.openComponentState()
  const extensionViewCard = Locator(`.ComponentStateCard[data-uid="${extensionView.uid}"]`)
  await expect(extensionViewCard).toBeVisible()
  const cardStatus = extensionViewCard.locator('.ComponentStateCardStatus')
  await expect(cardStatus).toHaveText('Open JSON state')

  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- verifies that the extension component card opens its live JSON editor
  await extensionViewCard.click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${extensionView.uid}.json`)
  const state = await Editor.getTextAsJson<ExtensionViewState>()
  const { count: initialCount } = state
  if (initialCount !== 1) {
    throw new Error(`Expected extension view count to be 1, got ${initialCount}`)
  }

  await Editor.setJsonAsText({ ...state, count: 2 })

  await expect(extensionViewContent).toHaveText('Extension count: 2')
  const { count: finalCount } = await ComponentState.getState<ExtensionViewState>(extensionView.uid)
  if (finalCount !== 2) {
    throw new Error(`Expected extension view count to be 2, got ${finalCount}`)
  }
}
