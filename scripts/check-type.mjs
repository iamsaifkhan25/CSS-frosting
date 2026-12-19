#!/usr/bin/env node
// Fails when UI text is too small or too faint to read comfortably:
//   • font sizes below 12px (text-[11px], text-[0.7rem] …)
//   • text-white / text-black below 65 % opacity (text-white/50 …)
//
// The glass preview mock-ups in src/components/glass/ are skipped: they are
// miniature UIs drawn to scale inside the generator and gallery, not site text.
// To allow one deliberate exception, put `type-check-ignore` in a comment on that line.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const SRC = join(ROOT, 'src')
const SKIP = [join('src', 'components', 'glass') + sep, `__tests__${sep}`]
const MIN_PX = 12
const MIN_OPACITY = 65

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (/\.(tsx|ts)$/.test(name)) yield path
  }
}

const SIZE = /(?<![\w-])text-\[(\d*\.?\d+)(px|rem)\]/g
const OPACITY = /(?<![\w-])text-(white|black)\/(?:(\d{1,3})|\[(0?\.\d+|\d{1,3}%)\])(?![\w])/g

const problems = []
for (const file of files(SRC)) {
  const rel = relative(ROOT, file)
  if (SKIP.some((s) => rel.includes(s))) continue
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (line.includes('type-check-ignore')) return
      for (const m of line.matchAll(SIZE)) {
        const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1])
        if (px < MIN_PX) problems.push(`${rel}:${i + 1}  ${m[0]} is ${px}px; use at least ${MIN_PX}px (text-xs)`)
      }
      for (const m of line.matchAll(OPACITY)) {
        const pct = m[2] !== undefined ? Number(m[2]) : m[3].endsWith('%') ? parseFloat(m[3]) : parseFloat(m[3]) * 100
        if (pct < MIN_OPACITY) problems.push(`${rel}:${i + 1}  ${m[0]} is ${pct}% opacity; use at least ${MIN_OPACITY}%`)
      }
    })
}

if (problems.length) {
  console.error(`Text size/contrast check failed (${problems.length}):\n` + problems.map((p) => `  ${p}`).join('\n'))
  process.exit(1)
}
console.log('Text size/contrast check passed.')
