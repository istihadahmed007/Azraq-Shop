"""Run with Playwright, Chromium, SDK file and local Vite build (local-test-only key)."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sdk, build = map(Path, sys.argv[1:])
origin = 'https://azraq.azraqtrips.com'
base = 'https://digi.vartualtutor.com/api/integrations/sdk/'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium')
    for blocked, field, value in [(False, 'email', 'qa@example.invalid'),
                                  (False, 'phone', '01700000000'),
                                  (True, 'email', 'qa@example.invalid')]:
        page = browser.new_page(service_workers='block')
        events, loads = [], []

        def intercept(route):
            url = route.request.url
            if url == base + 'nexus.js':
                loads.append(url)
                if blocked:
                    return route.abort()
                return route.fulfill(path=sdk)
            if url == base + 'collect':
                if route.request.method == 'POST':
                    assert route.request.headers['x-api-key'] == 'local-test-only'
                    events.append(route.request.post_data_json)
                return route.fulfill(headers={'Access-Control-Allow-Origin': '*',
                                              'Access-Control-Allow-Headers': '*',
                                              'Access-Control-Allow-Methods': 'POST'}, json={})
            if url.startswith(origin + '/'):
                path = build / (url[len(origin)+1:].split('?')[0] or 'index.html')
                if path.is_file() and path.resolve().is_relative_to(build.resolve()):
                    return route.fulfill(path=path)
            route.abort()

        page.route('**/*', intercept)
        page.goto(origin)
        page.wait_for_selector('#root > *')
        assert len(loads) == 1
        if not blocked:
            page.wait_for_function('!!window.NexusConnect')
        form = page.locator('form[data-nexus-form="azraq-signup"]')
        form.wait_for()
        assert form.count() == 1
        contact = form.locator('input')
        contact.fill('4111111111111111')
        form.locator('button').click()
        assert form.is_visible()
        contact.fill(value)
        # Trigger two submissions before React can unmount the form.
        form.evaluate('(form) => { form.requestSubmit(); form.requestSubmit(); }')
        page.get_by_text('Voucher Code Activated', exact=False).first.wait_for()
        page.evaluate("""repeat => {
          function submit(value, approved, extra = '') {
            const form = document.createElement('form');
            if (approved) form.dataset.nexusForm = 'azraq-signup';
            form.innerHTML = '<input type="text" data-nexus-contact="true">' + extra;
            form.elements[0].value = value;
            form.onsubmit = e => e.preventDefault();
            document.body.append(form);
            form.requestSubmit();
            form.remove();
          }

          submit(repeat, true);
          submit('4111111111111111', true);
          const fields = '<input name="email" value="private@example.invalid"><input name="cvv" value="123">';
          submit('private@example.invalid', false, fields);
          submit('private@example.invalid', true, fields);
          history.replaceState({}, '', '/?token=private');
          submit('private@example.invalid', true);
        }""", value.upper() if field == "email" else "+88" + value)
        page.wait_for_timeout(500)
        assert len(events) == (0 if blocked else 1), events
        for event in events:
            assert event[field] == value
            assert event['resource_id'] == '7b34c5e1-22d0-4fe5-834a-598aeb282f0b'
            assert event['event_type'] == 'lead.captured'
            assert set(event) <= {'resource_id','event_type','event_id','occurred_at',
                                  'form_name','email','phone','page_url'}
        assert page.locator('#root > *').count()
        print(field, 'SDK blocked', blocked, 'captured', len(events))
        page.close()
    browser.close()
