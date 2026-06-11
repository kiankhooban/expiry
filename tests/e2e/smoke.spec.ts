import { test, expect } from '@playwright/test'

/**
 * Expiry v2 smoke test: happy path across all three UI surfaces.
 *
 * Pages covered:
 *   /          : RadarPanel with 10 reversal module cards
 *   /cohort    : CohortDashboard with flagged patient worklist
 *   /patient/* : PatientReport with FlagCard + EvidenceTimeline
 *
 * Hard constraint: never click "Explain this flag", which triggers a Foundry
 * call. This suite must stay deterministic and zero-cost.
 */

test.describe('v2 smoke', () => {
  test('radar 10/10, cohort worklist, patient timeline', async ({ page }) => {

    // ------------------------------------------------------------------
    // 1. Radar page: assert 10 / 10 count chip and 10 module cards
    // ------------------------------------------------------------------
    await page.goto('/')

    // The status chip renders: {candidates.length} / 10  (font-mono, inside aria-live span)
    await expect(page.getByText('10 / 10')).toBeVisible()

    // Ten <article> elements (one per ModuleCard) live inside the
    // "Reversal modules" landmark section.
    const modulesSection = page.getByRole('region', { name: 'Reversal modules' })
    await expect(modulesSection).toBeVisible()
    const cards = modulesSection.locator('article')
    await expect(cards).toHaveCount(10)

    // ------------------------------------------------------------------
    // 2. Navigate to Cohort via the CTA link on the Radar hero
    // ------------------------------------------------------------------
    // "Scan a patient cohort" is the link text (RadarPanel line 73)
    await page.getByRole('link', { name: /scan a patient cohort/i }).click()
    await page.waitForURL('**/cohort')

    // "Cohort worklist" heading (CohortDashboard line 176-177, rendered as
    // "Cohort worklist" split across an em: visible text is "Cohort worklist")
    await expect(page.getByRole('heading', { name: /cohort worklist/i })).toBeVisible()

    // The worklist table has aria-label "Flagged patient worklist"
    // (CohortDashboard line 257). At least one body row must exist.
    const worklist = page.getByRole('region', { name: 'Flagged patient worklist' })
    await expect(worklist).toBeVisible()

    // Each row has a patient-name <Link> in the first <td>. We need at least one.
    const firstPatientLink = worklist.getByRole('link').first()
    await expect(firstPatientLink).toBeVisible()

    // ------------------------------------------------------------------
    // 3. Navigate to the first patient report
    // ------------------------------------------------------------------
    await firstPatientLink.click()
    await expect(page).toHaveURL(/\/patient\/.+/)

    // "Back to cohort worklist" link (PatientReport line 57)
    await expect(
      page.getByRole('link', { name: /back to cohort worklist/i })
    ).toBeVisible()

    // ------------------------------------------------------------------
    // 4. Assert EvidenceTimeline rendered (at least one instance)
    // ------------------------------------------------------------------
    // EvidenceTimeline renders a <section aria-label="Evidence timeline"> (line 76-77).
    // We assert at least one is visible.
    const firstTimeline = page.getByRole('region', { name: 'Evidence timeline' }).first()
    await expect(firstTimeline).toBeVisible()

    // The timeline renders both a desktop (hidden sm:flex) and mobile (sm:hidden)
    // layout, so text like "Prior guidance" appears twice in the DOM but only
    // one is visually shown. Use .first() to avoid strict-mode violations.
    await expect(firstTimeline.getByText('Prior guidance').first()).toBeVisible()
    await expect(firstTimeline.getByText('Reversal').first()).toBeVisible()
  })
})
