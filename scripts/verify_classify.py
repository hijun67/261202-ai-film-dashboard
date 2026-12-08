"""날짜별·주제별 분류(스토리보드 보관함) UI 검증 + 스크린샷.

로컬 정적 서버를 띄우고 1440×900 / 390×844 두 뷰포트에서
보기 전환(날짜별·주제별·전체), 날짜·주제 칩 필터, 카드 분류 편집,
추가 회차 저장 후 날짜 그룹 생성, 프롬프트 일괄 복사를 확인한다.

사용:
  python3 scripts/verify_classify.py [base_url] [out_dir] [prefix]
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
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/workspace/browser/afd-classify')
PREFIX = sys.argv[3] if len(sys.argv) > 3 else 'local'
PORT = 4201

CAPTURE_CSS = (
    '.capture-only .topbar { display: none !important; }\n'
    '.capture-only #toast { display: none !important; }'
)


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
    r = {}

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 1440, 'height': 900})
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        page = await ctx.new_page()
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: page_errors.append(str(e)))
        resp = await page.goto(url, wait_until='networkidle')
        r['status'] = resp.status if resp else None
        await page.wait_for_selector('.project', timeout=15000)
        await page.wait_for_selector('.sb-card', timeout=15000)

        # ---- 1. 기본 상태: 날짜별 그룹 ----
        r['archive_present'] = await page.locator('#archive-section').count()
        r['view_default'] = await page.locator('.view-btn[aria-pressed="true"]').inner_text()
        r['sb_cards'] = await page.locator('.sb-card').count()
        r['group_labels'] = await page.locator('.sb-group-head h3').all_inner_texts()
        r['group_counts'] = await page.locator('.sb-group-head span').all_inner_texts()
        r['date_chips'] = await page.locator('#classify [data-action="pick-date"]').all_inner_texts()
        r['topic_chips'] = await page.locator('#classify [data-action="pick-topic"]').all_inner_texts()
        r['summary'] = await page.locator('#archive-summary').inner_text()
        r['first_card_topics'] = await page.locator('.sb-card .sb-topic').all_inner_texts()
        r['project_meta_chips'] = await page.locator('.project .meta-chip').count()
        r['sb_edit_date_value'] = await page.locator('.sb-card .sb-edit input[type="date"]').first.input_value()

        await page.evaluate('window.scrollTo(0, 0)')
        await page.wait_for_timeout(300)
        r['shot_1440_top'] = str(OUT / f'{PREFIX}-1440-top.png')
        await page.screenshot(path=r['shot_1440_top'])

        arch = page.locator('#archive-section')
        await page.add_style_tag(content=CAPTURE_CSS)
        await page.evaluate("document.documentElement.classList.add('capture-only')")
        await arch.scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        r['shot_1440_archive_date'] = str(OUT / f'{PREFIX}-1440-archive-date.png')
        await page.screenshot(path=r['shot_1440_archive_date'])

        # ---- 2. 주제별 보기 ----
        await page.click('.view-btn[data-value="topic"]')
        await page.wait_for_timeout(250)
        r['topic_view_groups'] = await page.locator('.sb-group-head h3').all_inner_texts()
        r['topic_view_counts'] = await page.locator('.sb-group-head span').all_inner_texts()
        r['topic_view_cards'] = await page.locator('.sb-card').count()
        await arch.scroll_into_view_if_needed()
        await page.wait_for_timeout(250)
        r['shot_1440_archive_topic'] = str(OUT / f'{PREFIX}-1440-archive-topic.png')
        await page.screenshot(path=r['shot_1440_archive_topic'])

        # ---- 3. 날짜 칩 필터 (2026-12-03) ----
        await page.click('#classify [data-action="pick-date"][data-value="2026-12-03"]')
        await page.wait_for_timeout(300)
        r['filter_1203_cards'] = await page.locator('.sb-card').count()
        r['filter_1203_groups'] = await page.locator('.sb-group-head h3').all_inner_texts()
        r['filter_1203_projects'] = await page.locator('.project').count()
        r['filter_1203_pressed'] = await page.locator('#classify [data-action="pick-date"][aria-pressed="true"]').inner_text()
        r['filter_1203_topics'] = await page.locator('#classify [data-action="pick-topic"]').all_inner_texts()
        await arch.scroll_into_view_if_needed()
        await page.wait_for_timeout(250)
        r['shot_1440_archive_filtered'] = str(OUT / f'{PREFIX}-1440-archive-filtered.png')
        await page.screenshot(path=r['shot_1440_archive_filtered'])

        # ---- 4. 날짜 해제 + 주제 필터 ----
        await page.click('#classify [data-action="pick-date"][data-value="all"]')
        await page.wait_for_timeout(200)
        await page.click('#classify [data-action="pick-topic"][data-value="크리스마스 드라마"]')
        await page.wait_for_timeout(300)
        r['filter_xmas_cards'] = await page.locator('.sb-card').count()
        r['filter_xmas_projects'] = await page.locator('.projects .project').count() if await page.locator('.projects').count() else None
        r['filter_xmas_summary'] = await page.locator('#archive-summary').inner_text()
        await page.click('#classify [data-action="pick-topic"][data-value="all"]')
        await page.wait_for_timeout(200)

        # ---- 5. 카드에서 분류 편집 → localStorage ----
        first = page.locator('.sb-card').first
        sb_id = await first.get_attribute('data-storyboard')
        pid = await first.get_attribute('data-project')
        await first.locator('[data-sb-field="topic"]').fill('검증용 주제')
        await first.locator('[data-sb-field="topic"]').dispatch_event('change')
        await page.wait_for_timeout(400)
        r['edit_stored'] = await page.evaluate(
            f"""() => {{
                const raw = localStorage.getItem('ai-film-dashboard:v1');
                if (!raw) return null;
                const st = JSON.parse(raw);
                const pjt = st.projects.find((p) => p.id === '{pid}');
                if ('{sb_id}' === pjt.id + '-sb1') return {{ topic: pjt.topic }};
                const sb = (pjt.storyboards || []).find((s) => s.id === '{sb_id}');
                return sb ? {{ topic: sb.topic }} : null;
            }}"""
        )
        r['edit_chip_label'] = await page.locator('#classify [data-action="pick-topic"]').all_inner_texts()

        # ---- 6. 추가 회차 저장(일일 제작분 반영 경로) → 새 날짜 그룹 ----
        await page.locator('.scene [data-action="toggle"]').first.click()
        await page.wait_for_timeout(300)
        await page.evaluate(
            """() => {
                const key = 'ai-film-dashboard:v1';
                const st = JSON.parse(localStorage.getItem(key));
                const pjt = st.projects.find((p) => p.id === 'seoul-2099');
                pjt.storyboards = [{
                    id: 'seoul-2099-ep2-test', no: 2,
                    title: '2회차 · 검증용 회차', date: '2026-12-08', topic: 'SF 미스터리',
                    summary: '보관함 검증용',
                    scenes: [0,1,2,3,4].map((i) => ({
                        id: 'seoul-2099-e2-s' + (i+1), title: '검증 장면 ' + (i+1),
                        start: i*8, end: (i+1)*8, prompt: 'Cinematic test 16:9 ' + (i+1),
                        status: 'pending', camera: '', lighting: '', narration: '', dialogue: '', memo: '',
                    })),
                }];
                localStorage.setItem(key, JSON.stringify(st));
            }"""
        )
        await page.reload(wait_until='networkidle')
        await page.wait_for_selector('.sb-card')
        await page.wait_for_timeout(300)
        r['after_ep2_cards'] = await page.locator('.sb-card').count()
        r['after_ep2_groups'] = await page.locator('.sb-group-head h3').all_inner_texts()
        r['after_ep2_first_group'] = await page.locator('.sb-group-head h3').first.inner_text()
        r['after_ep2_project_meta'] = await page.locator('[data-project-card="seoul-2099"] .p-meta').inner_text()
        r['after_ep2_date_chips'] = await page.locator('#classify [data-action="pick-date"]').all_inner_texts()
        await arch.scroll_into_view_if_needed()
        await page.wait_for_timeout(250)
        r['shot_1440_archive_ep2'] = str(OUT / f'{PREFIX}-1440-archive-ep2.png')
        await page.screenshot(path=r['shot_1440_archive_ep2'])

        # ---- 7. 회차 프롬프트 일괄 복사 ----
        await page.locator('.sb-card [data-action="copy-storyboard"]').first.click()
        await page.wait_for_timeout(400)
        clip = await page.evaluate('navigator.clipboard.readText()')
        r['copy_len'] = len(clip)
        r['copy_head'] = clip[:70]

        # ---- 8. 초기 상태로 되돌려 최종 캡처 ----
        await page.evaluate('localStorage.clear()')
        await page.reload(wait_until='networkidle')
        await page.wait_for_timeout(500)
        r['desktop_overflow'] = await page.evaluate(
            'document.documentElement.scrollWidth - document.documentElement.clientWidth'
        )
        r['shot_1440_full'] = str(OUT / f'{PREFIX}-1440-full.png')
        await page.screenshot(path=r['shot_1440_full'], full_page=True)
        r['console_after_flow'] = len(console_errors)

        # ---- 9. 모바일 390×844 ----
        mob = await browser.new_context(
            viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True
        )
        await mob.grant_permissions(['clipboard-read', 'clipboard-write'])
        mp = await mob.new_page()
        mp.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        mp.on('pageerror', lambda e: page_errors.append(str(e)))
        await mp.goto(url, wait_until='networkidle')
        await mp.wait_for_selector('.sb-card', timeout=15000)
        await mp.wait_for_timeout(400)
        r['mobile_overflow'] = await mp.evaluate(
            'document.documentElement.scrollWidth - document.documentElement.clientWidth'
        )
        r['shot_390_top'] = str(OUT / f'{PREFIX}-390-top.png')
        await mp.screenshot(path=r['shot_390_top'])
        await mp.locator('#archive-section').scroll_into_view_if_needed()
        await mp.wait_for_timeout(250)
        r['shot_390_archive'] = str(OUT / f'{PREFIX}-390-archive.png')
        await mp.screenshot(path=r['shot_390_archive'])
        await mp.locator('.sb-card').first.scroll_into_view_if_needed()
        await mp.wait_for_timeout(250)
        r['shot_390_card'] = str(OUT / f'{PREFIX}-390-card.png')
        await mp.screenshot(path=r['shot_390_card'])
        await mp.locator('#archive-section').scroll_into_view_if_needed()
        await mp.click('#classify [data-action="pick-date"][data-value="2026-12-03"]')
        await mp.wait_for_timeout(300)
        r['mobile_filter_cards'] = await mp.locator('.sb-card').count()
        r['mobile_overflow_after'] = await mp.evaluate(
            'document.documentElement.scrollWidth - document.documentElement.clientWidth'
        )
        r['shot_390_filtered'] = str(OUT / f'{PREFIX}-390-filtered.png')
        await mp.screenshot(path=r['shot_390_filtered'])
        await mp.click('.view-btn[data-value="topic"]')
        await mp.wait_for_timeout(250)
        r['mobile_topic_groups'] = await mp.locator('.sb-group-head h3').count()
        await mp.screenshot(path=str(OUT / f'{PREFIX}-390-topic.png'))
        r['shot_390_topic'] = str(OUT / f'{PREFIX}-390-topic.png')

        await browser.close()

    r['page_errors'] = page_errors
    r['console_errors'] = console_errors
    print(json.dumps(r, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    httpd = None if BASE else start_server()
    import asyncio

    asyncio.run(run())
    if httpd:
        httpd.shutdown()
