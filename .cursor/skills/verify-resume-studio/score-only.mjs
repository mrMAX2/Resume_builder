import { createRequire } from 'node:module'
import { rolldown } from 'rolldown'

const require = createRequire(import.meta.url)
const modules = new Map()
for (const name of ['scoring', 'experience']) {
  const bundle = await rolldown({ input: `src/${name}.ts` })
  try {
    const { output } = await bundle.generate({ format: 'esm' })
    modules.set(name, `data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`)
  } finally {
    await bundle.close()
  }
}

await require('./ats-v2.cjs').verifyAtsV2({
  evaluate: (callback, fixtures) => callback(fixtures),
}, Object.fromEntries(modules))
