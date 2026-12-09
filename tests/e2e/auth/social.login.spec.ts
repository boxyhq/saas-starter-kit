import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../support/fixtures';

// The full sign-in uses a free Mockatoo test account; without
// MOCKATOO_TEST_EMAIL and MOCKATOO_TEST_PASSWORD the test skips.
const email = process.env.MOCKATOO_TEST_EMAIL;
const password = process.env.MOCKATOO_TEST_PASSWORD;

type SocialLoginFixture = {
  loginPage: LoginPage;
};

const test = base.extend<SocialLoginFixture>({
  loginPage: async ({ page }, use) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(new LoginPage(page));
  },
});

for (const provider of ['GitHub', 'Google']) {
  test(`Continue with ${provider} reaches the mock provider`, async ({
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.page
      .getByRole('button', { name: `Continue with ${provider}` })
      .click();
    await loginPage.page.waitForURL(
      /^https:\/\/app\.mockatoo\.globalunderdog\.com\//
    );
    await expect(loginPage.page.locator('#email')).toBeVisible();
  });

  test(`Sign in with ${provider}`, async ({ loginPage }) => {
    test.skip(
      !email || !password,
      'Set MOCKATOO_TEST_EMAIL and MOCKATOO_TEST_PASSWORD to run the full sign-in'
    );

    const page = loginPage.page;
    await loginPage.goto();
    await page
      .getByRole('button', { name: `Continue with ${provider}` })
      .click();
    await page.locator('#email').fill(email || '');
    await page.locator('#password').fill(password || '');
    await page.getByRole('button', { name: 'Log in with password' }).click();
    await page.getByRole('button', { name: 'Authorize' }).click();
    await page.waitForURL(/localhost:4002/);
    await expect(page).not.toHaveURL(/\/auth\/login/);

    const session = await (await page.request.get('/api/auth/session')).json();
    expect(session.user.email).toBe(email);
  });
}
