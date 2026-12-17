import type { Test } from '@lvce-editor/test-with-playwright'

interface ComponentInfo {
  readonly editable: boolean
  readonly moduleId: string
  readonly uid: number
}

export const name = 'viewlet.component-state-edit-problems'

export const test: Test = async ({ Command, ComponentState, Developer, Editor, expect, Locator, Main, Panel }) => {
  await Panel.open('Problems')
  const problemsMessage = Locator('.Problems .Message')
  await expect(problemsMessage).toBeVisible()
  const filter = Locator('.Panel .InputBox')
  await expect(filter).toBeVisible()
  for (const command of ['Problems.viewAsTable', 'Problems.viewAsList']) {
    await Command.execute(command)
    const problemsMessage2 = Locator('.Problems .Message')
    await expect(problemsMessage2).toBeVisible()
    await expect(filter).toBeVisible()
  }
  await Developer.openComponentState()
  const components = (await ComponentState.getComponents()) as readonly ComponentInfo[]
  const component = components.find((item) => item.moduleId === 'Problems')
  if (!component?.editable) {
    throw new Error(`Expected an editable Problems component, got ${JSON.stringify(components)}`)
  }

  // eslint-disable-next-line e2e/no-direct-click, @typescript-eslint/no-deprecated -- verifies the component state card, menu, or input interaction
  await Locator(`.ComponentStateCard[data-uid="${component.uid}"]`).click()
  const selectedTabTitle = Locator('.MainTabSelected .TabTitle')
  await expect(selectedTabTitle).toHaveText(`${component.uid}.json`)
  const editorView = Locator('.Editor')
  await expect(editorView).toContainText('{')
  const state = await Editor.getTextAsJson()
  await Editor.setJsonAsText({ ...state, filterValue: 'live state filter', inputSource: 2 })
  await Main.save()

  const updatedState = await ComponentState.getState(component.uid)
  if (updatedState.filterValue !== 'live state filter') {
    throw new Error(`Expected Problems filter to update, got ${updatedState.filterValue}`)
  }
  await expect(filter).toHaveValue('live state filter')
}
