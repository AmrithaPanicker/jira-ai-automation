```typescript
import { test, expect, Page } from '@playwright/test';
import { v4 as uuidv4 } from 'uuid'; // Recommended for generating unique test data like emails

// --- Configuration and Common Locators ---
// You would replace this with your actual application's registration URL
const BASE_URL = 'http://localhost:3000/register'; 

// Recommended: Use data-test-id attributes for robust locators
// Example: <input data-test-id="email-field" name="email" type="email" />
const EMAIL_FIELD = 'input[name="email"]';
const PASSWORD_FIELD = 'input[name="password"]';
const CONFIRM_PASSWORD_FIELD = 'input[name="confirmPassword"]';
const REGISTER_BUTTON = 'button[type="submit"]';

// Generic error/success messages
const SUCCESS_MESSAGE = '.success-message, [data-test-id="success-message"]';
const GENERIC_ERROR_MESSAGE = '.error-message, [data-test-id="generic-error-message"]';

// Specific inline error messages (adjust selectors based on your UI)
const EMAIL_ERROR_MESSAGE = '#email-error, [data-test-id="email-error"]';
const PASSWORD_ERROR_MESSAGE = '#password-error, [data-test-id="password-error"]';
const CONFIRM_PASSWORD_ERROR_MESSAGE = '#confirm-password-error, [data-test-id="confirm-password-error"]';

// Selector for the login link (if present on the registration page)
const LOGIN_LINK = 'a[href="/login"], [data-test-id="login-link"]';


// --- Helper Function for Registration Flow ---
/**
 * Fills out the registration form and clicks the register button.
 * Assumes being on the registration page already.
 * @param page The Playwright Page object.
 * @param email The email address to enter.
 * @param password The password to enter.
 * @param confirmPassword The confirm password to enter. If not provided, 'password' is used.
 */
async function registerUser(page: Page, email: string, password: string, confirmPassword?: string) {
    await page.fill(EMAIL_FIELD, email);
    await page.fill(PASSWORD_FIELD, password);
    await page.fill(CONFIRM_PASSWORD_FIELD, confirmPassword || password);
    await page.click(REGISTER_BUTTON);
}

// --- Test Suite Setup ---
test.beforeEach(async ({ page }) => {
    // Navigate to the registration page before each test
    await page.goto(BASE_URL);
});

// --- Test Cases ---

test('TC_REG_001 - Successful user registration with valid credentials', async ({ page }) => {
    // Generate a unique email for each test run to avoid conflicts
    const uniqueEmail = `user_${uuidv4()}@example.com`;
    const password = 'Password123!';

    await test.step('Fill registration form with valid data', async () => {
        await registerUser(page, uniqueEmail, password);
    });

    await test.step('Verify successful registration outcome', async () => {
        // Assert: User account is created, success message is displayed.
        // If the application redirects to a dashboard or login page, check the URL.
        await expect(page.locator(SUCCESS_MESSAGE)).toBeVisible();
        await expect(page.locator(SUCCESS_MESSAGE)).toHaveText(/Registration successful|Account created/i);
        // await expect(page).toHaveURL(/dashboard|login/); // Uncomment if there's a redirection

        // Note: Verifying confirmation email sending directly via UI is not possible.
        // This typically requires integration with an email testing service.
    });
});

test('TC_REG_002 - Attempt to register with an already registered email address', async ({ page }) => {
    const existingEmail = `existing_${uuidv4()}@example.com`;
    const password = 'Password123!';

    await test.step('Register a user first to make the email exist', async () => {
        await registerUser(page, existingEmail, password);
        await expect(page.locator(SUCCESS_MESSAGE)).toBeVisible();
        // Assuming redirection after successful registration, navigate back to register page
        await page.goto(BASE_URL);
    });

    await test.step('Attempt to register again with the same email', async () => {
        await registerUser(page, existingEmail, 'NewPassword456!');
    });

    await test.step('Verify "Email already registered" error message', async () => {
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toHaveText(/Email already registered/i);
        await expect(page).toHaveURL(BASE_URL); // User should remain on the registration page
    });
});

test('TC_REG_003 - Registration with invalid email format (no @ symbol)', async ({ page }) => {
    const invalidEmail = 'invalidemail.com';
    const password = 'Password123!';

    await test.step('Fill registration form with invalid email', async () => {
        await registerUser(page, invalidEmail, password);
    });

    await test.step('Verify "Invalid email format" error message', async () => {
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toHaveText(/Invalid email format|Please enter a valid email/i);
        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_004 - Registration with invalid email format (missing domain)', async ({ page }) => {
    const invalidEmail = 'user@.com'; // Or 'user@example'
    const password = 'Password123!';

    await test.step('Fill registration form with invalid email', async () => {
        await registerUser(page, invalidEmail, password);
    });

    await test.step('Verify "Invalid email format" error message', async () => {
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toHaveText(/Invalid email format|Please enter a valid email/i);
        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_005 - Registration with password less than 8 characters', async ({ page }) => {
    const uniqueEmail = `shortpass_${uuidv4()}@example.com`;
    const shortPassword = 'Pass1!'; // 6 characters

    await test.step('Fill registration form with short password', async () => {
        await registerUser(page, uniqueEmail, shortPassword);
    });

    await test.step('Verify "Password must be at least 8 characters" error message', async () => {
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toHaveText(/Password must be at least 8 characters/i);
        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_006 - Registration with password missing a number', async ({ page }) => {
    const uniqueEmail = `nopassnum_${uuidv4()}@example.com`;
    const passwordWithoutNumber = 'Password!!';

    await test.step('Fill registration form with password missing a number', async () => {
        await registerUser(page, uniqueEmail, passwordWithoutNumber);
    });

    await test.step('Verify "Password must contain at least one number" error message', async () => {
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toHaveText(/Password must contain at least one number/i);
        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_007 - Registration with password missing a special character', async ({ page }) => {
    const uniqueEmail = `nopasschar_${uuidv4()}@example.com`;
    const passwordWithoutSpecialChar = 'Password123';

    await test.step('Fill registration form with password missing a special character', async () => {
        await registerUser(page, uniqueEmail, passwordWithoutSpecialChar);
    });

    await test.step('Verify "Password must contain at least one special character" error message', async () => {
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toHaveText(/Password must contain at least one special character/i);
        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_008 - Registration with "Password" and "Confirm Password" fields not matching', async ({ page }) => {
    const uniqueEmail = `mismatchpass_${uuidv4()}@example.com`;
    const password = 'Password123!';
    const confirmPassword = 'Password456!'; // Mismatching password

    await test.step('Fill registration form with mismatching passwords', async () => {
        await registerUser(page, uniqueEmail, password, confirmPassword);
    });

    await test.step('Verify "Passwords do not match" error message', async () => {
        await expect(page.locator(CONFIRM_PASSWORD_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(CONFIRM_PASSWORD_ERROR_MESSAGE)).toHaveText(/Passwords do not match/i);
        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_009 - Attempt to register with all fields empty', async ({ page }) => {
    await test.step('Click Register button without entering any data', async () => {
        await page.click(REGISTER_BUTTON);
    });

    await test.step('Verify required field error messages', async () => {
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(EMAIL_ERROR_MESSAGE)).toHaveText(/Email is required/i);

        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(PASSWORD_ERROR_MESSAGE)).toHaveText(/Password is required/i);

        await expect(page.locator(CONFIRM_PASSWORD_ERROR_MESSAGE)).toBeVisible();
        await expect(page.locator(CONFIRM_PASSWORD_ERROR_MESSAGE)).toHaveText(/Confirm password is required/i);

        await expect(page).toHaveURL(BASE_URL);
    });
});

test('TC_REG_010 - Verify password field masks input', async ({ page }) => {
    await test.step('Enter text into the Password field', async () => {
        await page.fill(PASSWORD_FIELD, 'TestPassword123!');
    });

    await test.step('Verify the input type is "password" for masking', async () => {
        const inputType = await page.locator(PASSWORD_FIELD).getAttribute('type');
        expect(inputType).toBe('password');
        // Optionally, if there's a show/hide password toggle, test its functionality.
    });
});

test('TC_REG_011 - Verify "Confirm Password" field masks input', async ({ page }) => {
    await test.step('Enter text into the Confirm Password field', async () => {
        await page.fill(CONFIRM_PASSWORD_FIELD, 'TestPassword123!');
    });

    await test.step('Verify the input type is "password" for masking', async () => {
        const inputType = await page.locator(CONFIRM_PASSWORD_FIELD).getAttribute('type');
        expect(inputType).toBe('password');
    });
});

test('TC_REG_012 - User can navigate back to the login page from the registration page', async ({ page }) => {
    await test.step('Click on the "Login" or "Already have an account?" link', async () => {
        await page.click(LOGIN_LINK);
    });

    await test.step('Verify redirection to the login page', async () => {
        // Assert redirection to the login page (e.g., check URL or a prominent element on the login page)
        await expect(page).toHaveURL(/login/);
        await expect(page.locator('h1, h2, [data-test-id="login-heading"]')).toHaveText(/Login|Sign In/i); // Check for a heading on the login page
    });
});
```