import fs from 'node:fs'

const files = process.argv.slice(2)

function slugify(label) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8')
  let count = 0
  const usedIds = new Set()

  content = content.replace(/<(Input|Select|Textarea)\b([^>]*?)>/gs, (match, tag, attrs) => {
    if (/\bid=/.test(attrs)) return match
    const labelMatch = attrs.match(/label="([^"]+)"/)
    if (!labelMatch) return match
    let slug = slugify(labelMatch[1])
    let finalSlug = slug
    let n = 2
    while (usedIds.has(finalSlug)) {
      finalSlug = `${slug}-${n}`
      n++
    }
    usedIds.add(finalSlug)
    count++
    return `<${tag} id="${finalSlug}"${attrs}>`
  })

  fs.writeFileSync(file, content)
  console.log(`${file}: added ${count} ids`)
}
