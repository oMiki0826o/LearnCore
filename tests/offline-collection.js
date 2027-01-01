;async () => {
  const waitFor = async (probe, message) => {
    const deadline = performance.now() + 15000
    while (!probe()) {
      if (performance.now() > deadline) throw Error(message)
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
  }
  const expect = (condition, message) => {
    if (!condition) throw Error(message)
  }
  const button = (name) =>
    [...document.querySelectorAll('button')].find(
      (b) =>
        b.getAttribute('aria-label') === name ||
        b.textContent.trim() === name ||
        b.querySelector('strong')?.textContent === name,
    )
  const click = async (name) => {
    await waitFor(() => button(name), 'Missing button: ' + name)
    const control = button(name)
    expect(!control.disabled, 'Disabled button: ' + name)
    control.click()
  }
  const counts = { exams: 0, graded: 0, skipped: 0 }
  expect(!navigator.onLine, 'This test must be offline')
  const { expandIndex } = await import('./src/pack-index.js')
  const entries = await (await fetch('./packs/index.json')).json()
  for (const entry of entries) {
    const questions = expandIndex(entry)
    if (entry.families.includes('training')) {
      await click('練習')
      await click('國文')
      await click('國綜加強')
      await click('古文十五篇')
      await click('虯髯客傳')
      await click('字音')
      await click('開始練習')
      await waitFor(() => document.querySelector('.choice'), 'offline training')
      await click('返回題庫')
      continue
    }
    for (const year of new Set(questions.map((q) => q.source.year))) {
      await click('歷屆')
      await click(entry.families.includes('ast') ? '分科測驗歷屆' : '學測歷屆')
      await click(entry.subjects[0].name)
      await click(year + ' 學年度')
      const rows = questions
        .filter((q) => q.source.year === year)
        .sort((a, b) => Number(a.source.number) - Number(b.source.number))
      await click(rows[0].source.objectiveOnly ? '全部客觀題' : '完整試卷')
      await waitFor(() => document.querySelector('.session-count'), 'first question')
      let skipped = 0
      for (const [i, summary] of rows.entries()) {
        await waitFor(
          () =>
            document.querySelector('.session-count')?.textContent === i + 1 + ' / ' + rows.length,
          summary.id + ' loaded',
        )
        const { question: q } = await (
          await fetch('./packs/content/' + entry.id + '/question-' + summary.id + '.json')
        ).json()
        const counter = document.querySelector('.session-count')
        expect(counter?.textContent === i + 1 + ' / ' + rows.length, q.id + ' position')
        expect(
          document.querySelector('.source')?.textContent.endsWith('第 ' + q.source.number + ' 題'),
          q.id + ' number',
        )
        await waitFor(
          () => document.querySelector('.answer-controls')?.hidden === false,
          q.id + ' controls',
        )
        if (!i && q.source.family === 'ast') {
          const panel = document.querySelector('.original-pages')
          panel.open = true
          const img = panel.querySelector('img')
          await waitFor(() => img.complete && img.naturalWidth > 0, q.id + ' offline paper')
          const first = img.src
          panel.querySelectorAll('button')[1].click()
          await waitFor(
            () => img.src !== first && img.complete && img.naturalWidth > 0,
            q.id + ' next page',
          )
          panel.open = false
        }
        if (q.id === 'tw-gsat-science-115-q01') {
          const crop = document.querySelector('.question .source-crop')
          expect(
            crop && !crop.open && document.querySelector('.question .transcript').offsetHeight > 0,
            q.id + ' text first',
          )
          expect(
            document.querySelector('.choice-content').textContent === '0.001',
            q.id + ' numeric option',
          )
        }
        if (q.id === 'tw-gsat-english-111-q35') {
          expect(document.querySelector('.question .source-crop').open, q.id + ' picture options')
        }
        if (q.id === 'tw-gsat-math-b-111-q01') {
          await waitFor(
            () => document.querySelector('.question mjx-container'),
            q.id + ' inline formula',
          )
        }
        if (q.id === 'tw-gsat-science-115-q17') {
          const group = document.querySelector('.reading-material')
          expect(group.querySelector('.source-crop').open, q.id + ' diagram beside table')
          expect(group.querySelector('table').textContent.includes('−133℃'), q.id + ' lunar night')
        }
        if (q.id === 'tw-gsat-science-115-q16') {
          expect(document.querySelector('.question .source-crop').open, q.id + ' graph choices')
        }
        const originals = [...document.querySelectorAll('.source-crop')]
        for (const original of originals) {
          if (!original.open) {
            expect(!original.querySelector('img').hasAttribute('src'), q.id + ' deferred crop')
            original.querySelector('summary').click()
          }
        }
        const images = [...document.querySelectorAll('.exam-illustration')]
        if (images.length)
          await waitFor(() => images.every((img) => img.complete && img.naturalWidth > 0), q.id + ' open crop')
        const refs = [...(q.material?.assets ?? []), ...(q.assets ?? [])]
        expect(
          images.length === refs.length &&
            images.every(
              (img, j) => img.complete && img.naturalWidth > 0 && img.src.endsWith('/' + refs[j]),
            ),
          q.id + ' images',
        )
        if (/^tw-gsat-science-114-q5[567]$/.test(q.id)) {
          const transcript = document.querySelector('.reading-material .transcript')
          expect(transcript?.offsetHeight > 0, q.id + ' shared transcript')
          const values = [...transcript.querySelectorAll('tbody tr')].map((row) =>
            [...row.cells].map((cell) => cell.textContent).join('/'),
          )
          expect(
            values.join(',') ===
              '甲烷/CH₄/16/890,乙烷/C₂H₆/30/1560,丁烷/C₄H₁₀/58/2874,戊烷/C₅H₁₂/72/3509,辛烷/C₈H₁₈/114/5460',
            q.id + ' table',
          )
          const zoom = document.querySelector('.reading-material .illustration-window button')
          const width = zoom.offsetWidth
          zoom.click()
          expect(
            zoom.offsetWidth > 2 * width && document.documentElement.scrollWidth <= innerWidth,
            q.id + ' zoom',
          )
          zoom.click()
          expect(zoom.offsetWidth === width, q.id + ' reset zoom')
          if (q.source.number === '55') {
            const text = document.querySelector('.choice[data-id="B"] .choice-content')
            expect(text.textContent.includes('每克烷類'), q.id + ' option transcript')
          }
        }
        const r = q.response
        if (r.type === 'manual') {
          skipped++
          await click('跳過')
        } else {
          if (r.type === 'slots') {
            const cells = document.querySelectorAll('.slots input')
            expect(cells.length === r.answer.length, q.id + ' slots')
            cells.forEach((field, j) => {
              field.value = r.answer[j]
              field.dispatchEvent(new Event('input', { bubbles: true }))
            })
          } else {
            const choices = [...document.querySelectorAll('.choice')]
            expect(choices.length === r.options.length, q.id + ' choices')
            for (const id of r.answer) {
              const choice = choices.find((el) => el.dataset.id === id)
              expect(choice, q.id + ' missing option ' + id)
              choice.click()
            }
          }
          await click('確認答案')
          expect(document.querySelector('h2.correct')?.textContent === '答對了', q.id + ' grading')
        }
        await waitFor(() => document.querySelector('.solution-body h3'), q.id + ' solution')
        if (r.type === 'manual') {
          expect(
            document.querySelector('.solution-body').textContent.includes('參考答案：'),
            q.id + ' sample answer',
          )
          expect(document.querySelector('a[href="' + q.source.rubricUrl + '"]'), q.id + ' rubric')
        }
        await waitFor(() => button('下一題')?.disabled === false, 'Answer was not saved')
        await click('下一題')
      }
      const totals = [...document.querySelectorAll('.finish-panel .stat-tile strong')].map((node) =>
        Number(node.textContent),
      )
      expect(
        totals.join(',') === [rows.length - skipped, 0, skipped].join(','),
        entry.id + ' ' + year + ' summary ' + totals,
      )
      counts.graded += rows.length - skipped
      counts.skipped += skipped
      counts.exams++
      await click('返回題庫')
    }
  }
  return counts
}
