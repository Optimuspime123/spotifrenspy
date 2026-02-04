from playwright.sync_api import sync_playwright, expect

def verify_frontend():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Go to the local app
        page.goto("http://127.0.0.1:5001")

        # Check title
        expect(page).to_have_title("Spotify Friend Activity")

        # Check for Liquid Glass elements
        # We can't easily check CSS computations in headless mode visual verification easily via script logic,
        # but we can check if classes exist and take a screenshot.

        # Check if the navbar exists and has the new classes
        navbar = page.locator(".navbar")
        expect(navbar).to_be_visible()
        expect(navbar).to_have_class("navbar navbar-expand-lg glass lg-surface lg-hover")

        # Check if the "Live feed" pill exists
        expect(page.locator(".pill")).to_contain_text("Live")

        # Take a screenshot
        page.screenshot(path="verification/verification.png", full_page=True)
        print("Screenshot taken at verification/verification.png")

        browser.close()

if __name__ == "__main__":
    verify_frontend()
