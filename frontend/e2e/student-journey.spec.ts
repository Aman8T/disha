import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const officialSource = 'https://scholarships.gov.in/Students';

function sseTurn(turn: object) {
  return `event: phase\ndata: {"label":"Validating citations."}\n\nevent: turn\ndata: ${JSON.stringify(turn)}\n\n`;
}

test('clarification to possible match to official handoff', async ({ page }) => {
  await page.route('**/api/chat/stream', async (route) => {
    const body = route.request().postDataJSON();
    const turn = body.form_values ? {
      status: 'answered',
      answer: 'One possible match is available for you to verify. [S1]',
      ui: {
        type: 'open-json-ui', spec: { version: '1.0', components: [{ type: 'container', children: [
          { type: 'options', properties: { title: 'Possible matches', items: [{ title: 'Synthetic scholarship example [S1]', description: 'Confirm the current rules on the official service. [S1]', status: 'check' }] } },
          { type: 'steps', properties: { title: 'Next steps', items: [{ title: 'Check the official eligibility page [S1]' }] } },
          { type: 'source-button', properties: { source_id: 'S1', label: 'Verify on the official service' } },
        ] }] },
      },
      sources: [{ source_id: 'S1', title: 'National Scholarship Portal — Student services', url: officialSource }],
      notices: ['Synthetic UI fixture; no eligibility is guaranteed.'],
    } : {
      status: 'clarify',
      answer: 'A few non-identifying details will help narrow possible matches.',
      ui: {
        type: 'open-json-ui', spec: { version: '1.0', components: [{ type: 'question-form', properties: { title: 'Tell me only what is needed', submit_label: 'Check possible matches', fields: [
          { id: 'study_level', label: 'Study level', type: 'select', required: true, placeholder: null, options: [{ label: 'First-year undergraduate', value: 'ug_1' }] },
          { id: 'state', label: 'State', type: 'text', required: true, placeholder: 'For example, Odisha', options: null },
        ] } }] },
      },
      sources: [], notices: [],
    };
    await route.fulfill({ status: 200, contentType: 'text/event-stream', body: sseTurn(turn) });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'What do you need help with today?' })).toBeVisible();
  await page.getByRole('button', { name: 'Find scholarships I may qualify for' }).click();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('heading', { name: 'Tell me only what is needed' })).toBeVisible();

  await page.getByLabel('Study level').selectOption('ug_1');
  await page.getByLabel('State').fill('Odisha');
  await page.getByRole('button', { name: 'Check possible matches' }).click();

  await expect(page.getByRole('heading', { name: 'Possible matches' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open official source: Synthetic scholarship example' })).toHaveAttribute('href', officialSource);
  const handoff = page.getByRole('link', { name: /Verify on the official service/ });
  await expect(handoff).toHaveAttribute('href', officialSource);
  await expect(page.locator('body')).not.toContainText('guaranteed eligibility');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('language switch updates the full home interface', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Language').selectOption('hi');
  await expect(page.getByRole('heading', { name: 'आज आपको किस बारे में मदद चाहिए?' })).toBeVisible();
  await expect(page.getByPlaceholder('दिशा से सवाल पूछें…')).toBeVisible();
});

test('home has no serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''))).toEqual([]);
});
