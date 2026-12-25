
const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const SCREENSHOT_DIR = path.join(__dirname, '../../screenshots');
const EDGE_DEBUG_URL = 'http://127.0.0.1:9222';

if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const FIELD_SELECTORS = {
    name: [
        'input[name="name"]',
        'input[name="fullName"]',
        'input[placeholder*="name" i]',
        '#applicant-name',
        '#name'
    ],

    email: [
        'input[name="email"]',
        'input[type="email"]',
        '#email',
        '#applicant-email'
    ],

    phone: [
        'input[name="phone"]',
        'input[name="mobile"]',
        'input[type="tel"]',
        '#phone',
        '#mobile'
    ],

    resume: [
        'input[type="file"][name*="resume" i]',
        'input[type="file"][name*="cv" i]',
        'input[type="file"]'
    ],

    submit: [
        'button[type="submit"]',
        'input[type="submit"]',
        'button[aria-label*="Submit" i]',
        '.apply-btn'
    ]
};

function sleep(ms) {
    return new Promise(function(resolve) {
        setTimeout(resolve, ms);
    });
}

async function isUsable(page, element) {
    try {
        return await element.evaluate(function(el) {
            if (!el || !el.isConnected) {
                return false;
            }

            const style = window.getComputedStyle(el);
            const rect = el.getBoundingClientRect();

            return (
                rect.width > 0 &&
                rect.height > 0 &&
                style.display !== 'none' &&
                style.visibility !== 'hidden' &&
                !el.disabled &&
                el.getAttribute('aria-disabled') !== 'true'
            );
        });
    } catch (error) {
        return false;
    }
}

async function trySelectors(page, selectors) {
    for (const selector of selectors) {
        let element = null;

        try {
            element = await page.$(selector);

            if (element && await isUsable(page, element)) {
                return {
                    el: element,
                    selector: selector
                };
            }

            if (element) {
                await element.dispose();
            }
        } catch (error) {
            if (element) {
                try {
                    await element.dispose();
                } catch (disposeError) {}
            }
        }
    }

    return null;
}

async function safeType(page, selectors, value) {
    if (!value) {
        return false;
    }

    const found = await trySelectors(page, selectors);

    if (!found) {
        return false;
    }

    try {
        await found.el.click({ timeout: 5000 });

        await found.el.evaluate(function(el) {
            el.value = '';
            el.dispatchEvent(new Event('input', {
                bubbles: true
            }));
        });

        await found.el.type(String(value), {
            delay: 40
        });

        console.log('[autoApply] Field filled:', found.selector);

        return true;
    } catch (error) {
        console.log('[autoApply] Field error:', error.message);
        return false;
    } finally {
        try {
            await found.el.dispose();
        } catch (error) {}
    }
}

async function isLinkedInLoginVisible(page) {
    try {
        return await page.evaluate(function() {
            const selectors = [
                '.contextual-sign-in-modal',
                '.sign-in-form__submit-btn--full-width',
                '.contextual-sign-in-modal__sign-in-with-email-cta'
            ];

            return selectors.some(function(selector) {
                const elements = document.querySelectorAll(selector);

                return Array.from(elements).some(function(el) {
                    const style = window.getComputedStyle(el);
                    const rect = el.getBoundingClientRect();

                    return (
                        rect.width > 0 &&
                        rect.height > 0 &&
                        style.display !== 'none' &&
                        style.visibility !== 'hidden'
                    );
                });
            });
        });
    } catch (error) {
        return false;
    }
}

async function isLinkedInAuthenticated(page) {
    try {
        return await page.evaluate(function() {
            const selectors = [
                'img.global-nav__me-photo',
                'button[aria-label^="Me"]',
                'a[href*="/mynetwork/"]',
                'a[href*="/messaging/"]'
            ];

            return selectors.some(function(selector) {
                const elements = document.querySelectorAll(selector);

                return Array.from(elements).some(function(el) {
                    const style = window.getComputedStyle(el);
                    const rect = el.getBoundingClientRect();

                    return (
                        rect.width > 0 &&
                        rect.height > 0 &&
                        style.display !== 'none' &&
                        style.visibility !== 'hidden'
                    );
                });
            });
        });
    } catch (error) {
        return false;
    }
}

async function waitForLinkedInLogin(page) {
    console.log('[autoApply] LinkedIn login required.');
    console.log('[autoApply] Please sign in manually in Edge.');

    await page.bringToFront();

    const startTime = Date.now();
    const timeout = 120000;

    while (Date.now() - startTime < timeout) {
        await sleep(2000);

        const modalVisible = await isLinkedInLoginVisible(page);

        if (!modalVisible) {
            const authenticated = await isLinkedInAuthenticated(page);

            if (authenticated) {
                console.log('[autoApply] LinkedIn login verified.');
                return true;
            }
        }
    }

    console.log('[autoApply] LinkedIn login could not be verified.');

    return false;
}

async function findLinkedInApplyAction(page) {
    const elements = await page.$$('a, button');

    for (const element of elements) {
        try {
            const info = await element.evaluate(function(el) {
                const style = window.getComputedStyle(el);
                const rect = el.getBoundingClientRect();

                return {
                    text: (el.innerText || el.textContent || '')
                        .trim()
                        .replace(/\s+/g, ' '),
                    tag: el.tagName,
                    href: el.href || null,
                    visible: (
                        rect.width > 0 &&
                        rect.height > 0 &&
                        style.display !== 'none' &&
                        style.visibility !== 'hidden'
                    ),
                    disabled: (
                        el.disabled ||
                        el.getAttribute('aria-disabled') === 'true'
                    )
                };
            });

            if (
                info.visible &&
                !info.disabled &&
                info.text.toLowerCase() === 'apply'
            ) {
                return {
                    element: element,
                    info: info
                };
            }

            await element.dispose();
        } catch (error) {
            try {
                await element.dispose();
            } catch (disposeError) {}
        }
    }

    return null;
}

async function safeClick(page, selectors) {
    for (const selector of selectors) {
        let element = null;

        try {
            element = await page.waitForSelector(selector, {
                visible: true,
                timeout: 2500
            });

            if (!element) {
                continue;
            }

            await element.evaluate(function(el) {
                el.scrollIntoView({
                    behavior: 'instant',
                    block: 'center'
                });
            });

            await sleep(500);

            if (!await isUsable(page, element)) {
                continue;
            }

            await element.click({
                timeout: 5000
            });

            console.log('[autoApply] Clicked:', selector);

            return true;
        } catch (error) {
            console.log(
                '[autoApply] Click failed:',
                selector,
                error.message
            );
        } finally {
            if (element) {
                try {
                    await element.dispose();
                } catch (error) {}
            }
        }
    }

    return false;
}

async function checkApplicationConfirmation(page) {
    try {
        const pageText = await page.evaluate(function() {
            return document.body.innerText.toLowerCase();
        });

        const messages = [
            'application submitted',
            'application was submitted',
            'successfully applied',
            'application has been received',
            'your application was sent',
            'application sent',
            'you applied on'
        ];

        return messages.some(function(message) {
            return pageText.includes(message);
        });
    } catch (error) {
        return false;
    }
}

async function saveScreenshot(page, screenshotPath) {
    try {
        await page.screenshot({
            path: screenshotPath,
            fullPage: true
        });
    } catch (error) {
        console.log('[autoApply] Screenshot error:', error.message);
    }
}

async function applyToJob(jobUrl, userProfile) {
    let browser = null;
    let page = null;

    const screenshotPath = path.join(
        SCREENSHOT_DIR,
        'apply-' + Date.now() + '.png'
    );

    try {
        // Connect to the already-running Microsoft Edge.
        browser = await puppeteer.connect({
            browserURL: EDGE_DEBUG_URL,
            defaultViewport: null
        });

        console.log('[autoApply] Connected to Microsoft Edge.');

        // Open a new tab in the existing Edge window.
        page = await browser.newPage();

        await page.setViewport({
            width: 1280,
            height: 800
        });

        console.log('[autoApply] Navigating to:', jobUrl);

        await page.goto(jobUrl, {
            waitUntil: 'domcontentloaded',
            timeout: 45000
        });

        await sleep(3000);

        const hostname = new URL(page.url()).hostname;
        const isLinkedIn = hostname.endsWith('linkedin.com');

        if (isLinkedIn) {
            console.log('[autoApply] LinkedIn page detected.');

            if (await isLinkedInLoginVisible(page)) {
                const loggedIn = await waitForLinkedInLogin(page);

                if (!loggedIn) {
                    await saveScreenshot(page, screenshotPath);

                    return {
                        success: false,
                        status: 'Manual Review',
                        error: 'LinkedIn login could not be verified',
                        screenshot: screenshotPath
                    };
                }
            }

            if (!await isLinkedInAuthenticated(page)) {
                await saveScreenshot(page, screenshotPath);

                return {
                    success: false,
                    status: 'Manual Review',
                    error: 'LinkedIn authenticated session not detected',
                    screenshot: screenshotPath
                };
            }

            const applyAction = await findLinkedInApplyAction(page);

            if (!applyAction) {
                await saveScreenshot(page, screenshotPath);

                return {
                    success: false,
                    status: 'Manual Review',
                    error: 'LinkedIn Apply action not found',
                    screenshot: screenshotPath
                };
            }

            try {
                await applyAction.element.evaluate(function(el) {
                    el.scrollIntoView({
                        behavior: 'instant',
                        block: 'center'
                    });
                });

                await sleep(500);

                if (!await isUsable(page, applyAction.element)) {
                    throw new Error('Apply action is not usable');
                }

                await applyAction.element.click({
                    timeout: 5000
                });

                console.log('[autoApply] LinkedIn Apply action clicked.');
            } finally {
                try {
                    await applyAction.element.dispose();
                } catch (error) {}
            }

            await sleep(4000);

            await saveScreenshot(page, screenshotPath);

            const currentUrl = page.url();

            if (!currentUrl.includes('linkedin.com')) {
                return {
                    success: false,
                    status: 'Manual Review',
                    error: 'External application opened; review is required',
                    screenshot: screenshotPath
                };
            }

            const confirmed = await checkApplicationConfirmation(page);

            if (confirmed) {
                return {
                    success: true,
                    status: 'Applied',
                    screenshot: screenshotPath
                };
            }

            return {
                success: false,
                status: 'Manual Review',
                error: 'LinkedIn application requires further steps or confirmation',
                screenshot: screenshotPath
            };
        }

        // External application form workflow.
        console.log('[autoApply] External application page detected.');

        await safeType(page, FIELD_SELECTORS.name, userProfile.name);
        await safeType(page, FIELD_SELECTORS.email, userProfile.email);
        await safeType(page, FIELD_SELECTORS.phone, userProfile.phone);

        if (
            userProfile.resumePath &&
            fs.existsSync(userProfile.resumePath)
        ) {
            const fileInput = await trySelectors(
                page,
                FIELD_SELECTORS.resume
            );

            if (fileInput) {
                try {
                    await fileInput.el.uploadFile(userProfile.resumePath);
                    console.log('[autoApply] Resume uploaded.');
                } finally {
                    await fileInput.el.dispose();
                }
            }
        }

        await saveScreenshot(page, screenshotPath);

        const clicked = await safeClick(
            page,
            FIELD_SELECTORS.submit
        );

        if (!clicked) {
            return {
                success: false,
                status: 'Manual Review',
                error: 'Application submit button not found',
                screenshot: screenshotPath
            };
        }

        await sleep(4000);

        await saveScreenshot(page, screenshotPath);

        const confirmed = await checkApplicationConfirmation(page);

        if (confirmed) {
            console.log('[autoApply] Application confirmation detected.');

            return {
                success: true,
                status: 'Applied',
                screenshot: screenshotPath
            };
        }

        return {
            success: false,
            status: 'Manual Review',
            error: 'Application submission was not confirmed',
            screenshot: screenshotPath
        };

    } catch (error) {
        console.error('[autoApply error]', error.message);

        if (page) {
            await saveScreenshot(page, screenshotPath);
        }

        return {
            success: false,
            status: 'Failed',
            error: error.message,
            screenshot: screenshotPath
        };

    } finally {
        // Close only the tab created by this function.
        // Do not close Microsoft Edge.
        if (page) {
            try {
                await page.close();
            } catch (error) {}
        }

        // Disconnect Puppeteer but keep Edge running.
        if (browser) {
            try {
                await browser.disconnect();
                console.log('[autoApply] Disconnected from Edge. Edge remains open.');
            } catch (error) {}
        }
    }
}

module.exports = {
    applyToJob
};
