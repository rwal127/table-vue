import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const EXCLUDED_FILES = new Set(['package-lock.json', 'scripts/check-privacy.mjs'])

const FORBIDDEN_PATTERNS = [
  {
    label: 'local home path',
    pattern: /\/Users\/|\/home\/|~\/Code/,
  },
  {
    label: 'SSH key filename',
    pattern: /\b(?:id_ed25519|id_rsa)\b|\.(?:p8|pem)\b/,
  },
  {
    label: 'secret token prefix',
    pattern: /\b(?:ghp_|github_pat_|sk-)[A-Za-z0-9_-]*/,
  },
]

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g

function isAllowedEmail(email) {
  if (email === 'git@github.com') {
    return true
  }

  return /@example\.[A-Za-z]+$/.test(email) || email.endsWith('@acme.example')
}

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((file) => file !== '' && !EXCLUDED_FILES.has(file))

const matches = []
let scanned = 0

for (const file of tracked) {
  let content

  try {
    content = readFileSync(file, 'utf8')
  } catch {
    continue
  }

  scanned += 1
  const lines = content.split(/\r?\n/)

  lines.forEach((line, index) => {
    const lineNumber = index + 1

    for (const { label, pattern } of FORBIDDEN_PATTERNS) {
      const match = pattern.exec(line)

      if (match !== null) {
        matches.push(`${file}:${lineNumber}: forbidden ${label}: ${match[0]}`)
      }
    }

    for (const match of line.matchAll(EMAIL_PATTERN)) {
      if (!isAllowedEmail(match[0])) {
        matches.push(
          `${file}:${lineNumber}: forbidden email address: ${match[0]}`,
        )
      }
    }
  })
}

if (matches.length > 0) {
  console.error(matches.join('\n'))
  process.exit(1)
}

console.log(`Privacy check passed (${scanned} files scanned).`)
