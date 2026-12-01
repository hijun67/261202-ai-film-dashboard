"""로컬/라이브 페이지 검증: 콘솔 에러, 장면·프롬프트·상태 토글·새 장면·기기 저장 확인."""
import json, sys, asyncio
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/browser/local'
PREFIX = sys.argv[3] if len(sys.argv) > 3 else 'local'

async def main():
    errors, console_errors = [], []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1)
        page = await ctx.new_page()
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        resp = await page.goto(URL, wait_until='networkidle')
        print('status', resp.status if resp else None)
        await page.wait_for_selector('.project', timeout=8000)

        # 핵심 콘텐츠
        title = await page.title()
        hero = await page.inner_text('.hero-title')
        scenes = await page.locator('.scene').count()
        prompts = await page.locator('textarea.prompt').count()
        plan_title = await page.inner_text('.plan-title')
        plan_date = await page.inner_text('.plan-date b')
        spec_badge = await page.inner_text('.project.is-active .spec-badge')
        spec_hero = await page.inner_text('.hero-spec')
        ep_count = await page.locator('.ep').count()
        print('title', title)
        print('hero', hero.replace('\n', ' '))
        print('scenes', scenes, 'prompts', prompts)
        print('plan', plan_title, '|', plan_date)
        print('spec_badge', spec_badge, '| hero_spec', spec_hero)
        print('episodes', ep_count)

        # 기획안 탭 3개 순회
        tabs = page.locator('.plan-tab')
        print('plan_tabs', await tabs.count())
        for i in range(await tabs.count()):
            await tabs.nth(i).click()
            await page.wait_for_timeout(150)
            print('  tab', i, (await page.inner_text('.plan-title')).strip(), '|', (await page.inner_text('.plan-date b')).strip())

        # 프롬프트 복사 버튼
        await page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
        first_copy = page.locator('.scene').first.locator('[data-action="copy"]')
        await first_copy.click()
        await page.wait_for_timeout(400)
        clip = await page.evaluate('navigator.clipboard.readText()')
        print('clipboard_len', len(clip), 'starts', clip[:48])

        # 상태 토글 → 진행률 변화
        before = await page.inner_text('.hero-side .ring-label')
        await page.locator('.scene').first.locator('[data-action="toggle"]').click()
        await page.wait_for_timeout(300)
        after = await page.inner_text('.hero-side .ring-label')
        print('scene_toggle', before.replace('\n', ' '), '->', after.replace('\n', ' '))

        # 프롬프트 편집 → localStorage 저장
        ta = page.locator('textarea.prompt').first
        await ta.fill('TEST PROMPT EDIT 16:9')
        await page.wait_for_timeout(600)
        stored = await page.evaluate("JSON.parse(localStorage.getItem('ai-film-dashboard:v1')).projects[0].scenes[0].prompt")
        print('stored_prompt', stored)

        # 새 장면 추가
        await page.locator('[data-action="add-scene"]').first.click()
        await page.wait_for_selector('#scene-dialog[open]')
        await page.fill('#scene-form input[name="title"]', '장면 5 테스트')
        await page.fill('#scene-form textarea[name="prompt"]', 'Cinematic test prompt 16:9.')
        await page.click('#scene-form button[type="submit"]')
        await page.wait_for_timeout(400)
        print('scenes_after_add', await page.locator('.scene').count())
        print('stored_scenes', await page.evaluate("JSON.parse(localStorage.getItem('ai-film-dashboard:v1')).projects[0].scenes.length"))

        # 기기 카드 편집
        dev = page.locator('.device[data-device="office"]')
        await dev.locator('[data-device-field="credits"]').fill('48')
        await dev.locator('[data-device-field="credits"]').dispatch_event('change')
        await page.wait_for_timeout(500)
        print('device_credit', await page.evaluate("JSON.parse(localStorage.getItem('ai-film-dashboard:v1')).devices.find(d=>d.id==='office').credits"))

        # PC 스크린샷 (깨끗한 초기 데이터 상태로)
        await page.evaluate("localStorage.clear()")
        await page.reload(wait_until='networkidle')
        await page.wait_for_timeout(500)
        await page.evaluate('window.scrollTo(0, 0)')
        await page.wait_for_timeout(250)
        await page.screenshot(path=f'{OUT}/{PREFIX}-1440-top.png')
        await page.screenshot(path=f'{OUT}/{PREFIX}-1440-full.png', full_page=True)
        plan = page.locator('#plan')
        await plan.scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/{PREFIX}-1440-plan.png')
        await page.locator('.devices-section').scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/{PREFIX}-1440-devices.png')

        # 모바일 390
        mob = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await mob.new_page()
        mp.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        mp.on('pageerror', lambda e: errors.append(str(e)))
        await mp.goto(URL, wait_until='networkidle')
        await mp.wait_for_selector('.project')
        await mp.wait_for_timeout(400)
        await mp.evaluate('window.scrollTo(0, 0)')
        await mp.wait_for_timeout(200)
        await mp.screenshot(path=f'{OUT}/{PREFIX}-390-top.png')
        await mp.locator('.project.is-active .episodes').scroll_into_view_if_needed()
        await mp.wait_for_timeout(250)
        await mp.screenshot(path=f'{OUT}/{PREFIX}-390-episodes.png')
        await mp.locator('#plan').scroll_into_view_if_needed()
        await mp.wait_for_timeout(300)
        await mp.screenshot(path=f'{OUT}/{PREFIX}-390-plan.png')
        await mp.locator('.devices-section').scroll_into_view_if_needed()
        await mp.wait_for_timeout(300)
        await mp.screenshot(path=f'{OUT}/{PREFIX}-390-devices.png')
        # 가로 스크롤 여부
        overflow = await mp.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        print('mobile_horizontal_overflow', overflow)

        await browser.close()

    print('pageerrors', json.dumps(errors, ensure_ascii=False))
    print('console_errors', json.dumps(console_errors[:10], ensure_ascii=False))

asyncio.run(main())
