"""대시보드 UI 검증 + 새 작품 2편 스크린샷.

로컬 정적 서버를 직접 띄우고 Playwright로 1440px/390px 두 뷰포트를 확인한다.

사용:
  python3 scripts/verify_ui.py [base_url] [out_dir] [prefix]
base_url을 주면 그 주소를 그대로 쓴다(라이브 검증). 생략하면 로컬 서버를 띄운다.
"""
import json
import sys
import threading
import functools
import http.server
import socketserver
import pathlib

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith('http') else ''
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/workspace/browser/local')
PREFIX = sys.argv[3] if len(sys.argv) > 3 else 'local'
PORT = 4199
CHROME = '/workspace/tmp/pw-browsers/chromium-1255/chrome-linux64/chrome'

NEW = [
    ('apgujeong-guest', '압구정의 작은 손님'),
    ('matrix-code-return', '매트릭스: 코드의 귀환'),
]

# 캡처용: 고정 상단바가 카드 위에 겹쳐 보이지 않게 하고, 프롬프트가 잘리지 않게 펼친다.
CAPTURE_CSS = '.capture-only .topbar { display: none !important; }\n.capture-only #toast { display: none !important; }'
EXPAND_JS = '''(root) => {
  root.querySelectorAll('textarea.prompt').forEach((el) => {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 4 + 'px';
    el.style.overflow = 'hidden';
  });
}'''


def start_server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


async def run():
    OUT.mkdir(parents=True, exist_ok=True)
    url = BASE or f'http://127.0.0.1:{PORT}/'
    console_errors, page_errors = [], []
    results = {}

    async with async_playwright() as p:
        try:
            browser = await p.chromium.launch(executable_path=CHROME)
        except Exception:
            # 시스템 라이브러리가 빠진 환경에서는 Playwright 기본(headless shell)로 띄운다.
            browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 1440, 'height': 1000})
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        page = await ctx.new_page()
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: page_errors.append(str(e)))
        resp = await page.goto(url, wait_until='networkidle')
        results['status'] = resp.status if resp else None
        await page.wait_for_selector('.project', timeout=15000)
        await page.add_style_tag(content=CAPTURE_CSS)

        results['title'] = await page.title()
        results['projects'] = await page.locator('.project').count()
        results['scenes'] = await page.locator('.scene').count()
        results['charsets'] = await page.locator('.charset').count()
        results['char_cards'] = await page.locator('.char-card').count()
        results['subtitles'] = await page.locator('.scene .line-text').all_inner_texts()

        for pid, name in NEW:
            card = page.locator(f'[data-project-card="{pid}"]')
            await card.scroll_into_view_if_needed()
            await page.wait_for_timeout(250)
            results[f'{pid}_seen'] = await card.count()
            results[f'{pid}_title'] = await card.locator('.p-title').inner_text()
            results[f'{pid}_badge'] = await card.locator('.spec-badge').inner_text()
            results[f'{pid}_chars'] = await card.locator('.char-card').count()
            results[f'{pid}_scenes'] = await card.locator('.scene').count()
            results[f'{pid}_char_names'] = await card.locator('.char-top strong').all_inner_texts()
            results[f'{pid}_prompt_len'] = await card.locator('textarea.char-prompt').evaluate_all(
                '(els) => els.map((e) => e.value.length)'
            )
            results[f'{pid}_shot_1440'] = str(OUT / f'{PREFIX}-{pid}-1440.png')
            await card.evaluate(EXPAND_JS)
            await page.evaluate("document.documentElement.classList.add('capture-only')")
            await page.wait_for_timeout(150)
            await card.screenshot(path=results[f'{pid}_shot_1440'])
            await page.evaluate("document.documentElement.classList.remove('capture-only')")

            # 캐릭터셋 복사 버튼 → 클립보드
            await card.locator('[data-action="copy-charset"]').click()
            await page.wait_for_timeout(350)
            clip = await page.evaluate('navigator.clipboard.readText()')
            results[f'{pid}_charset_clip_len'] = len(clip)

            # 진행 체크 토글 → localStorage 반영
            first_scene = card.locator('.scene').first
            await first_scene.locator('[data-action="toggle"]').click()
            await page.wait_for_timeout(350)
            done = await page.evaluate(
                f"JSON.parse(localStorage.getItem('ai-film-dashboard:v1')).projects"
                f".find(p=>p.id==='{pid}').scenes[0].status"
            )
            results[f'{pid}_toggle'] = done
            await first_scene.locator('[data-action="toggle"]').click()
            await page.wait_for_timeout(250)

        # 기존 3트랙 + Arrakis 유지 확인
        for pid in ['seoul-2099', '3am-bus', 'xmas-bells', 'arrakis-prime']:
            results[f'kept_{pid}'] = await page.locator(f'[data-project-card="{pid}"]').count()

        # 콘솔/레이아웃: 데스크탑 가로 넘침
        results['desktop_overflow'] = await page.evaluate(
            'document.documentElement.scrollWidth - document.documentElement.clientWidth'
        )
        await page.evaluate("localStorage.clear()")
        await page.reload(wait_until='networkidle')
        await page.wait_for_timeout(500)
        results['shot_1440_top'] = str(OUT / f'{PREFIX}-1440-top.png')
        await page.screenshot(path=results['shot_1440_top'])
        results['shot_1440_full'] = str(OUT / f'{PREFIX}-1440-full.png')
        await page.screenshot(path=results['shot_1440_full'], full_page=True)

        # ---- 모바일 390 ----
        mob = await browser.new_context(
            viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True
        )
        await mob.grant_permissions(['clipboard-read', 'clipboard-write'])
        mp = await mob.new_page()
        mp.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        mp.on('pageerror', lambda e: page_errors.append(str(e)))
        await mp.goto(url, wait_until='networkidle')
        await mp.wait_for_selector('.project', timeout=15000)
        await mp.add_style_tag(content=CAPTURE_CSS)
        await mp.wait_for_timeout(400)
        results['mobile_overflow'] = await mp.evaluate(
            'document.documentElement.scrollWidth - document.documentElement.clientWidth'
        )
        for pid, name in NEW:
            card = mp.locator(f'[data-project-card="{pid}"]')
            await card.scroll_into_view_if_needed()
            await mp.wait_for_timeout(300)
            results[f'{pid}_shot_390'] = str(OUT / f'{PREFIX}-{pid}-390.png')
            await card.evaluate(EXPAND_JS)
            await mp.evaluate("document.documentElement.classList.add('capture-only')")
            await mp.wait_for_timeout(150)
            await card.screenshot(path=results[f'{pid}_shot_390'])
            # 읽기 쉬운 뷰포트 컷: 캐릭터셋 / 첫 장면
            await card.locator('.charset').scroll_into_view_if_needed()
            await mp.wait_for_timeout(250)
            results[f'{pid}_shot_390_charset'] = str(OUT / f'{PREFIX}-{pid}-390-charset.png')
            await mp.screenshot(path=results[f'{pid}_shot_390_charset'])
            await card.locator('.scene').first.scroll_into_view_if_needed()
            await mp.wait_for_timeout(250)
            results[f'{pid}_shot_390_scene'] = str(OUT / f'{PREFIX}-{pid}-390-scene.png')
            await mp.screenshot(path=results[f'{pid}_shot_390_scene'])
            await mp.evaluate("document.documentElement.classList.remove('capture-only')")
        await mp.evaluate('window.scrollTo(0,0)')
        await mp.wait_for_timeout(200)
        results['shot_390_top'] = str(OUT / f'{PREFIX}-390-top.png')
        await mp.screenshot(path=results['shot_390_top'])

        await browser.close()

    results['page_errors'] = page_errors
    results['console_errors'] = console_errors
    print(json.dumps(results, ensure_ascii=False, indent=2))
    return results


if __name__ == '__main__':
    httpd = None if BASE else start_server()
    import asyncio

    asyncio.run(run())
    if httpd:
        httpd.shutdown()
