import { test, expect } from '@playwright/test'

/**
 * Patient Lab smoke test. Deterministic, zero cost: never hits /api/explain.
 */
test.describe('patient lab', () => {
  test('blank patient is clear; aspirin + age 62 flags aspirin', async ({ page }) => {
    await page.goto('/try')

    // Blank patient starts clear.
    await expect(page.getByText(/no active reversals/i)).toBeVisible()

    // Set age to 62.
    const age = page.getByRole('spinbutton', { name: /age/i })
    await age.fill('62')

    // Toggle Aspirin on.
    await page.getByRole('switch', { name: 'Aspirin' }).click()

    // The aspirin flag appears in the live panel.
    await expect(
      page.getByRole('heading', { name: /aspirin for primary cvd prevention/i })
    ).toBeVisible()
  })
})
