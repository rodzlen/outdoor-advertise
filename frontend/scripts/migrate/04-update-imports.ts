#!/usr/bin/env tsx
/**
 * 04-update-imports.ts
 * Updates all import paths after file migrations
 * Uses import-mapping.json as the source of truth
 *
 * Usage: pnpm tsx scripts/migrate/04-update-imports.ts [--dry-run] [--verbose]
 */

import fs from 'fs/promises'
import path from 'path'
import { glob } from 'glob'

interface ImportMapping {
  version: string
  description: string
  mappings: {
    features: Record<string, any>
    components: Record<string, any>
    lib: Record<string, any>
    swagger: Record<string, any>
  }
}

interface UpdateResult {
  file: string
  changes: number
  updates: { from: string; to: string; count: number }[]
}

async function loadMappings(): Promise<ImportMapping> {
  const mappingPath = path.join(process.cwd(), 'scripts/migrate/import-mapping.json')
  const content = await fs.readFile(mappingPath, 'utf-8')
  return JSON.parse(content)
}

function generateReplacementRules(mappings: ImportMapping): Map<string, string> {
  const rules = new Map<string, string>()

  // Features mappings
  Object.entries(mappings.mappings.features).forEach(([oldPath, config]: [string, any]) => {
    if (config.subMappings) {
      // Handle sub-mappings (like campaign)
      Object.entries(config.subMappings).forEach(([subOld, subNew]) => {
        rules.set(subOld as string, subNew as string)
      })
    } else if (typeof config.target === 'string') {
      // Simple string mapping
      rules.set(oldPath, config.target)
    } else if (typeof config.target === 'object') {
      // Object mapping (like map components)
      Object.entries(config.target).forEach(([specificOld, specificNew]) => {
        rules.set(specificOld as string, specificNew as string)
      })
    }
  })

  // Components mappings
  Object.entries(mappings.mappings.components).forEach(([oldPath, config]: [string, any]) => {
    if (typeof config.target === 'string') {
      rules.set(oldPath, config.target)
    }
  })

  // Lib mappings (excluding services that should use Swagger)
  Object.entries(mappings.mappings.lib).forEach(([oldPath, config]: [string, any]) => {
    if (config.action === 'DELETE_AND_USE_SWAGGER' && config.swaggerEquivalents) {
      // Map old service paths to their Swagger equivalents
      Object.entries(config.swaggerEquivalents).forEach(([serviceName, swaggerPath]) => {
        const oldServicePath = `@/lib/api/services/${serviceName}`
        rules.set(oldServicePath, swaggerPath as string)
      })
    } else if (typeof config.target === 'string') {
      rules.set(oldPath, config.target)
    }
  })

  return rules
}

async function updateImportsInFile(
  filePath: string,
  rules: Map<string, string>,
  dryRun: boolean,
  verbose: boolean
): Promise<UpdateResult> {
  const content = await fs.readFile(filePath, 'utf-8')
  let updatedContent = content
  const updates: { from: string; to: string; count: number }[] = []

  // Sort rules by length (longest first) to handle more specific paths first
  const sortedRules = Array.from(rules.entries()).sort((a, b) => b[0].length - a[0].length)

  sortedRules.forEach(([oldPath, newPath]) => {
    // Create regex to match the import path
    // Match: from 'oldPath' or from "oldPath"
    const regex = new RegExp(
      `from\\s+(['"])${oldPath.replace(/\//g, '\\/')}\\1`,
      'g'
    )

    const matches = (updatedContent.match(regex) || []).length

    if (matches > 0) {
      updatedContent = updatedContent.replace(
        regex,
        `from $1${newPath}$1`
      )

      updates.push({
        from: oldPath,
        to: newPath,
        count: matches
      })

      if (verbose) {
        console.log(`  ${oldPath} → ${newPath} (${matches}x)`)
      }
    }
  })

  const totalChanges = updates.reduce((sum, u) => sum + u.count, 0)

  if (totalChanges > 0 && !dryRun) {
    await fs.writeFile(filePath, updatedContent, 'utf-8')
  }

  return {
    file: filePath.replace(process.cwd() + '/src/', ''),
    changes: totalChanges,
    updates
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const verbose = process.argv.includes('--verbose')

  console.log('🔄 Import Path Update Script')
  console.log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE'}`)
  console.log(`Verbose: ${verbose ? 'ON' : 'OFF'}\n`)

  // Load mappings
  console.log('📋 Loading import mappings...')
  const mappings = await loadMappings()
  const rules = generateReplacementRules(mappings)

  console.log(`Found ${rules.size} replacement rules\n`)

  // Find all TypeScript files
  const srcDir = path.join(process.cwd(), 'src')
  const files = await glob('**/*.{ts,tsx}', {
    cwd: srcDir,
    ignore: ['**/node_modules/**']
  })

  console.log(`📂 Scanning ${files.length} files...\n`)

  const results: UpdateResult[] = []
  let totalFiles = 0
  let totalChanges = 0

  for (const file of files) {
    const filePath = path.join(srcDir, file)

    if (verbose) {
      console.log(`\n📄 ${file}`)
    }

    const result = await updateImportsInFile(filePath, rules, dryRun, verbose)

    if (result.changes > 0) {
      results.push(result)
      totalFiles++
      totalChanges += result.changes

      if (!verbose) {
        console.log(
          `${dryRun ? '[DRY RUN] ' : ''}✏️  ${result.file}: ${result.changes} import(s) updated`
        )
      }
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Summary:')
  console.log('='.repeat(60))
  console.log(`Files scanned: ${files.length}`)
  console.log(`Files updated: ${totalFiles}`)
  console.log(`Total import changes: ${totalChanges}`)

  // Top changed files
  if (results.length > 0) {
    console.log('\n📈 Top 10 Most Changed Files:')
    results
      .sort((a, b) => b.changes - a.changes)
      .slice(0, 10)
      .forEach((result, index) => {
        console.log(`  ${index + 1}. ${result.file}: ${result.changes} changes`)
      })
  }

  if (dryRun) {
    console.log('\n⚠️  This was a DRY RUN. No actual changes were made.')
    console.log('Run without --dry-run to apply changes.')
  } else {
    console.log('\n✅ Import updates complete!')
    console.log('\n⚠️  Next steps:')
    console.log('1. Run validation: pnpm tsx scripts/migrate/05-validate.ts')
    console.log('2. Run type checking: pnpm tsc --noEmit')
    console.log('3. Run tests: pnpm test')
  }

  // Save detailed report
  const reportPath = path.join(process.cwd(), 'scripts/migrate/import-update-report.json')
  await fs.writeFile(
    reportPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        summary: {
          filesScanned: files.length,
          filesUpdated: totalFiles,
          totalChanges
        },
        details: results
      },
      null,
      2
    )
  )

  console.log(`\n📄 Detailed report saved to: ${reportPath}`)
}

main().catch(console.error)
