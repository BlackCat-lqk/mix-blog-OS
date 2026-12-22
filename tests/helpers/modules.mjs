import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const root = new URL('../../', import.meta.url)

export function readProject(file) {
  return fs.readFileSync(new URL(file, root), 'utf8')
}

// Use a fresh module for each fixture and require explicit stubs. Falling back to
// real imports could start browser side effects or network calls during unit tests.
export function loadSource(source, imports = {}, filename = 'fixture.ts') {
  const output = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require, module, exports) {\n${output}\n})`, { filename })(
    (name) => {
      if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected import: ${name}`)
      return imports[name]
    },
    module,
    module.exports,
  )
  return module.exports
}

export function loadProject(file, imports = {}) {
  return loadSource(readProject(file), imports, file)
}
