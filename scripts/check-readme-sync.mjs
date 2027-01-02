#!/usr/bin/env node
// Eleven-language README sync gate: verifies all 11 standard hyphenated README
// files exist and share section-count parity, install command parity, the
// canonical 11-language switcher, and environment/configuration key parity.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const FILES = [
  'README.md',
  'README-zh-TW.md',
  'README-en.md',
  'README-ja.md',
  'README-ko.md',
  'README-hi.md',
  'README-es.md',
  'README-pt.md',
  'README-fr.md',
  'README-de.md',
  'README-ru.md',
]
const INSTALL_COMMAND = 'dsh plugin --profile <profile> add dsh-freight-audit'
const CANONICAL_SWITCHER =
  '[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)'
const EXPECTED_KEYS = ['DSH_FREIGHT_HOME']

const failures = []
const read = (file) => {
  const filePath = path.join(root, file)
  if (!existsSync(filePath)) {
    failures.push(`${file} is missing`)
    return ''
  }
  const text = readFileSync(filePath, 'utf8')
  if (text.trim() === '') {
    failures.push(`${file} is empty`)
    return ''
  }
  return text
}

const sectionCount = (text) => (text.match(/^## /gmu) ?? []).length

const contents = FILES.map(read)
const source = contents[0]
if (!source) {
  console.error('readme-sync failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}
const expectedSections = sectionCount(source)

for (let index = 0; index < FILES.length; index++) {
  const file = FILES[index]
  const text = contents[index]
  if (!text) continue
  const count = sectionCount(text)
  if (count !== expectedSections) {
    failures.push(`${file}: ${count} '## ' sections, expected ${expectedSections}`)
  }
  if (!text.includes(INSTALL_COMMAND)) {
    failures.push(`${file}: missing install command "${INSTALL_COMMAND}"`)
  }
  if (!text.includes(CANONICAL_SWITCHER)) {
    failures.push(`${file}: missing the canonical 11-language switcher`)
  }
  for (const key of EXPECTED_KEYS) {
    if (!text.includes(`\`${key}\``)) {
      failures.push(`${file}: missing key \`${key}\``)
    }
  }
}

if (failures.length > 0) {
  console.error('readme-sync failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(`readme-sync: all ${FILES.length} READMEs share ${expectedSections} sections, 1 install command, canonical 11-language switcher, and ${EXPECTED_KEYS.length} config key`)
