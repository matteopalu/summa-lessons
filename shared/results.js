// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// Pure functions: from the answers of a class to what a chart or a picture shows.
// They return totals and points, never who gave which answer.

function groupLabels(groups) {
  return [`Up to ${groups[0]}`, ...groups.slice(1).map((g, i) => `${groups[i]} to ${g}`), `Over ${groups.at(-1)}`]
}

/** Rows { label, count } of a set of answers. Numbers are gathered into the groups written in the lesson. */
export function tally(source, answers, groups) {
  const values = Object.values(answers ?? {})
  if (source.type === 'choice') {
    return source.options.map((label) => ({ label, count: values.filter((v) => v === label).length }))
  }
  return groupLabels(groups).map((label, i) => ({
    label,
    count: values.filter((v) => (i === 0 || v > groups[i - 1]) && (i === groups.length || v <= groups[i])).length,
  }))
}

/**
 * What an activity needs on screen. `sets` describes each set of data: its name, how many answers it holds
 * and the lesson they come from. `rows` (charts) and `points` (pictures) follow the same order.
 */
export function resultOf(activity, collected, answers) {
  if (!['bars', 'compare', 'picture'].includes(activity.type)) return null
  const sources = activity.data.map((id) => collected.get(id))
  const twoLessons = sources.length === 2 && sources[0].lesson !== sources[1].lesson
  const sets = sources.map((s, i) => ({
    name: twoLessons ? `Lesson ${s.lesson + 1}` : sources.length === 2 ? ['Before', 'After'][i] : 'Our class',
    total: Object.keys(answers[s.id] ?? {}).length,
    lesson: s.lesson + 1,
  }))
  if (activity.type === 'picture') {
    // Sorted by position: the order in which answers arrived could help guess whose they are.
    const points = sources.map((s) =>
      Object.values(answers[s.id] ?? {})
        .map(({ x, y }) => ({ x, y }))
        .toSorted((a, b) => a.x - b.x || a.y - b.y),
    )
    return { sets, points, image: sources[0].image, alt: sources[0].alt }
  }

  const tallies = sources.map((s) => tally(s, answers[s.id], activity.groups))
  const unit = sources[0].unit ?? null
  if (activity.type === 'bars') return { sets, unit, rows: tallies[0].map(({ label, count }) => ({ label, values: [count] })) }
  const percent = (i, k) => (sets[i].total ? Math.round((tallies[i][k].count / sets[i].total) * 100) : 0)
  const other = activity.with
  if (other) sets.push({ name: other.name, source: other.source ?? null })
  return {
    sets,
    unit,
    rows: tallies[0].map(({ label }, k) => ({ label, values: [percent(0, k), other ? other.percent[label] : percent(1, k)] })),
  }
}
