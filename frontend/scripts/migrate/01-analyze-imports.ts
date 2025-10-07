#!/usr/bin/env tsx
/**
 * 01-analyze-imports.ts
 * Analyzes all import statements in the codebase and generates a detailed report
 *
 * Usage: pnpm tsx scripts/migrate/01-analyze-imports.ts
 */

import fs from 'fs/promises'
import path from 'path'
import { glob } from 'glob'

interface ImportAnalysis {
  file: string
  line: number
  importPath: string
  importedItems: string[]
  rawLine: string
}

interface CategoryAnalysis {
  category: string
  totalImports: number
  uniquePaths: Set<string>
  imports: ImportAnalysis[]
}

interface AnalysisReport {
  timestamp: string
  summary: {
    totalFiles: number
    totalImports: number
    categories: {
      features: number
      components: number
      lib: number
      hooks: number
      types: number
      utils: number
      stores: number
      constants: number
      domains: number
    }
  }
  details: {
    features: ImportAnalysis[]
    components: ImportAnalysis[]
    lib: ImportAnalysis[]
    hooks: ImportAnalysis[]
    types: ImportAnalysis[]
    utils: ImportAnalysis[]
    stores: ImportAnalysis[]
    constants: ImportAnalysis[]
    domains: ImportAnalysis[]
  }
  riskAssessment: {
    highRisk: string[]
    mediumRisk: string[]
    lowRisk: string[]
  }
}

const IMPORT_REGEX = /import\s+(?:{([^}]+)}|(\w+)|\*\s+as\s+(\w+))\s+from\s+['"]([^'"]+)['"]/g

async function analyzeFile(filePath: string): Promise<ImportAnalysis[]> {
  const content = await fs.readFile(filePath, 'utf-8')
  const lines = content.split('\n')
  const imports: ImportAnalysis[] = []

  lines.forEach((line, index) => {
    const matches = [...line.matchAll(IMPORT_REGEX)]
    matches.forEach((match) => {
      const [fullMatch, namedImports, defaultImport, namespaceImport, importPath] = match

      if (importPath.startsWith('@/')) {
        const importedItems: string[] = []

        if (namedImports) {
          importedItems.push(...namedImports.split(',').map(item => item.trim()))
        }
        if (defaultImport) {
          importedItems.push(defaultImport)
        }
        if (namespaceImport) {
          importedItems.push(`* as ${namespaceImport}`)
        }

        imports.push({
          file: filePath.replace(process.cwd() + '/src/', ''),
          line: index + 1,
          importPath,
          importedItems,
          rawLine: line.trim()
        })
      }
    })
  })

  return imports
}

function categorizeImport(importPath: string): string {
  if (importPath.startsWith('@/features')) return 'features'
  if (importPath.startsWith('@/components')) return 'components'
  if (importPath.startsWith('@/lib')) return 'lib'
  if (importPath.startsWith('@/hooks')) return 'hooks'
  if (importPath.startsWith('@/types')) return 'types'
  if (importPath.startsWith('@/utils')) return 'utils'
  if (importPath.startsWith('@/stores')) return 'stores'
  if (importPath.startsWith('@/constants')) return 'constants'
  if (importPath.startsWith('@/domains')) return 'domains'
  return 'other'
}

function assessRisk(imports: ImportAnalysis[]): {
  highRisk: string[]
  mediumRisk: string[]
  lowRisk: string[]
} {
  const highRisk: string[] = []
  const mediumRisk: string[] = []
  const lowRisk: string[] = []

  const pathUsageCount = new Map<string, number>()

  imports.forEach((imp) => {
    const count = pathUsageCount.get(imp.importPath) || 0
    pathUsageCount.set(imp.importPath, count + 1)
  })

  pathUsageCount.forEach((count, path) => {
    if (count >= 10) {
      highRisk.push(`${path} (used in ${count} files)`)
    } else if (count >= 5) {
      mediumRisk.push(`${path} (used in ${count} files)`)
    } else {
      lowRisk.push(`${path} (used in ${count} files)`)
    }
  })

  return { highRisk, mediumRisk, lowRisk }
}

async function main() {
  console.log('🔍 Analyzing imports in the codebase...\n')

  const srcDir = path.join(process.cwd(), 'src')
  const files = await glob('**/*.{ts,tsx}', {
    cwd: srcDir,
    ignore: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}', '**/node_modules/**']
  })

  console.log(`📂 Found ${files.length} TypeScript files\n`)

  const allImports: ImportAnalysis[] = []

  for (const file of files) {
    const filePath = path.join(srcDir, file)
    const imports = await analyzeFile(filePath)
    allImports.push(...imports)
  }

  console.log(`📊 Analyzed ${allImports.length} import statements\n`)

  // Categorize imports
  const categorized: Record<string, ImportAnalysis[]> = {
    features: [],
    components: [],
    lib: [],
    hooks: [],
    types: [],
    utils: [],
    stores: [],
    constants: [],
    domains: []
  }

  allImports.forEach((imp) => {
    const category = categorizeImport(imp.importPath)
    if (categorized[category]) {
      categorized[category].push(imp)
    }
  })

  // Generate summary statistics
  const summary = {
    totalFiles: files.length,
    totalImports: allImports.length,
    categories: {
      features: categorized.features.length,
      components: categorized.components.length,
      lib: categorized.lib.length,
      hooks: categorized.hooks.length,
      types: categorized.types.length,
      utils: categorized.utils.length,
      stores: categorized.stores.length,
      constants: categorized.constants.length,
      domains: categorized.domains.length
    }
  }

  // Assess risk
  const riskAssessment = assessRisk(allImports)

  // Create report
  const report: AnalysisReport = {
    timestamp: new Date().toISOString(),
    summary,
    details: categorized,
    riskAssessment
  }

  // Write report to JSON
  const reportPath = path.join(process.cwd(), 'scripts/migrate/import-analysis-report.json')
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2))

  // Print summary
  console.log('📈 Import Analysis Summary:\n')
  console.log(`Total Files: ${summary.totalFiles}`)
  console.log(`Total Imports: ${summary.totalImports}\n`)
  console.log('Category Breakdown:')
  Object.entries(summary.categories).forEach(([category, count]) => {
    console.log(`  ${category.padEnd(12)}: ${count}`)
  })

  console.log('\n🚨 Risk Assessment:\n')
  console.log(`High Risk (≥10 usages): ${riskAssessment.highRisk.length} paths`)
  riskAssessment.highRisk.slice(0, 5).forEach(path => console.log(`  ⚠️  ${path}`))

  console.log(`\nMedium Risk (5-9 usages): ${riskAssessment.mediumRisk.length} paths`)
  riskAssessment.mediumRisk.slice(0, 5).forEach(path => console.log(`  ⚡ ${path}`))

  console.log(`\nLow Risk (<5 usages): ${riskAssessment.lowRisk.length} paths`)

  console.log(`\n✅ Report saved to: ${reportPath}`)
}

main().catch(console.error)
