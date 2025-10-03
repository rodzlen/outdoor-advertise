#!/usr/bin/env tsx
/**
 * 05-validate.ts
 * Validates the migration was successful
 * - Checks for orphaned files
 * - Validates import paths
 * - Checks TypeScript compilation
 * - Verifies directory structure
 *
 * Usage: pnpm tsx scripts/migrate/05-validate.ts
 */

import fs from 'fs/promises'
import path from 'path'
import { glob } from 'glob'
import { execSync } from 'child_process'

interface ValidationResult {
  category: string
  status: 'pass' | 'warn' | 'fail'
  message: string
  details?: string[]
}

async function checkOrphanedFiles(): Promise<ValidationResult> {
  const srcDir = path.join(process.cwd(), 'src')

  // Check if old features directory still exists
  try {
    const featuresPath = path.join(srcDir, 'features')
    await fs.access(featuresPath)

    // Directory exists, check if it has any files
    const files = await glob('**/*.{ts,tsx}', { cwd: featuresPath })

    if (files.length > 0) {
      return {
        category: 'Orphaned Files (CRITICAL)',
        status: 'fail',
        message: `❌ MIGRATION INCOMPLETE: ${files.length} files still in features/ directory. features/ MUST be completely empty!`,
        details: files.slice(0, 10).map(f => `features/${f}`)
      }
    }

    return {
      category: 'Orphaned Files',
      status: 'warn',
      message: 'Features directory is empty but still exists. Please delete: rm -rf src/features'
    }
  } catch {
    return {
      category: 'Orphaned Files',
      status: 'pass',
      message: '✅ features/ directory has been deleted (CORRECT)'
    }
  }
}

async function checkInvalidImports(): Promise<ValidationResult> {
  const srcDir = path.join(process.cwd(), 'src')
  const files = await glob('**/*.{ts,tsx}', {
    cwd: srcDir,
    ignore: ['**/node_modules/**']
  })

  const invalidImports: string[] = []

  // Patterns that should no longer exist
  const deprecatedPatterns = [
    /@\/features\//,
    /@\/lib\/api\/services\//,
    /@\/components\/ui\/modal-v2\//,
    /@\/generated\/swagger\/Admin사용자/,
    /@\/generated\/swagger\/Admin약관/,
    /@\/generated\/swagger\/Media카테고리/,
    /@\/generated\/swagger\/User사용자/,
    /@\/generated\/swagger\/User약관/
  ]

  for (const file of files) {
    const filePath = path.join(srcDir, file)
    const content = await fs.readFile(filePath, 'utf-8')

    deprecatedPatterns.forEach((pattern) => {
      if (pattern.test(content)) {
        invalidImports.push(`${file} contains deprecated import: ${pattern.source}`)
      }
    })
  }

  if (invalidImports.length > 0) {
    return {
      category: 'Invalid Imports',
      status: 'fail',
      message: `Found ${invalidImports.length} files with deprecated import patterns`,
      details: invalidImports.slice(0, 10)
    }
  }

  return {
    category: 'Invalid Imports',
    status: 'pass',
    message: 'No deprecated import patterns found'
  }
}

async function checkTypeScriptCompilation(): Promise<ValidationResult> {
  try {
    console.log('  Running TypeScript type check...')
    execSync('pnpm tsc --noEmit', {
      cwd: process.cwd(),
      stdio: 'pipe'
    })

    return {
      category: 'TypeScript',
      status: 'pass',
      message: 'TypeScript compilation successful'
    }
  } catch (error: any) {
    const output = error.stdout?.toString() || error.stderr?.toString() || ''
    const errorLines = output.split('\n').filter((line: string) => line.includes('error TS'))

    return {
      category: 'TypeScript',
      status: 'fail',
      message: `TypeScript compilation failed with ${errorLines.length} errors`,
      details: errorLines.slice(0, 10)
    }
  }
}

async function checkDirectoryStructure(): Promise<ValidationResult> {
  const srcDir = path.join(process.cwd(), 'src')
  const requiredDirs = [
    'app',
    'components',
    'hooks',
    'types',
    'utils',
    'stores',
    'constants',
    'generated/swagger',
    'domains'
  ]

  const missing: string[] = []

  for (const dir of requiredDirs) {
    try {
      await fs.access(path.join(srcDir, dir))
    } catch {
      missing.push(dir)
    }
  }

  if (missing.length > 0) {
    return {
      category: 'Directory Structure',
      status: 'warn',
      message: `Missing ${missing.length} expected directories`,
      details: missing
    }
  }

  return {
    category: 'Directory Structure',
    status: 'pass',
    message: 'All expected directories exist'
  }
}

async function checkSwaggerDirectories(): Promise<ValidationResult> {
  const swaggerDir = path.join(process.cwd(), 'src/generated/swagger')

  const expectedDirs = [
    'admin-users',
    'admin-terms',
    'media-categories',
    'user-users',
    'user-terms'
  ]

  const koreanDirs = [
    'Admin사용자',
    'Admin약관',
    'Media카테고리',
    'User사용자',
    'User약관'
  ]

  const issues: string[] = []

  // Check for Korean directories (should not exist)
  for (const dir of koreanDirs) {
    try {
      await fs.access(path.join(swaggerDir, dir))
      issues.push(`Korean directory still exists: ${dir}`)
    } catch {
      // Good, directory doesn't exist
    }
  }

  // Check for English directories (should exist)
  for (const dir of expectedDirs) {
    try {
      await fs.access(path.join(swaggerDir, dir))
    } catch {
      issues.push(`Expected directory missing: ${dir}`)
    }
  }

  if (issues.length > 0) {
    return {
      category: 'Swagger Directories',
      status: 'fail',
      message: `Found ${issues.length} issues with Swagger directories`,
      details: issues
    }
  }

  return {
    category: 'Swagger Directories',
    status: 'pass',
    message: 'All Swagger directories correctly renamed'
  }
}

async function checkImportConsistency(): Promise<ValidationResult> {
  const srcDir = path.join(process.cwd(), 'src')
  const files = await glob('**/*.{ts,tsx}', {
    cwd: srcDir,
    ignore: ['**/node_modules/**']
  })

  const importStats = {
    '@/app': 0,
    '@/components': 0,
    '@/hooks': 0,
    '@/types': 0,
    '@/utils': 0,
    '@/domains': 0,
    '@/generated/swagger': 0,
    '@/stores': 0,
    '@/constants': 0
  }

  for (const file of files) {
    const filePath = path.join(srcDir, file)
    const content = await fs.readFile(filePath, 'utf-8')

    Object.keys(importStats).forEach((pattern) => {
      const regex = new RegExp(`from ['"]${pattern.replace(/\//g, '\\/')}`, 'g')
      const matches = (content.match(regex) || []).length
      importStats[pattern as keyof typeof importStats] += matches
    })
  }

  const details = Object.entries(importStats)
    .filter(([_, count]) => count > 0)
    .map(([path, count]) => `${path}: ${count} imports`)

  return {
    category: 'Import Consistency',
    status: 'pass',
    message: 'Import statistics collected',
    details
  }
}

async function main() {
  console.log('🔍 Migration Validation Script\n')

  const validations: ValidationResult[] = []

  // Run all validations
  console.log('1️⃣ Checking for orphaned files...')
  validations.push(await checkOrphanedFiles())

  console.log('2️⃣ Checking for invalid imports...')
  validations.push(await checkInvalidImports())

  console.log('3️⃣ Checking directory structure...')
  validations.push(await checkDirectoryStructure())

  console.log('4️⃣ Checking Swagger directories...')
  validations.push(await checkSwaggerDirectories())

  console.log('5️⃣ Checking import consistency...')
  validations.push(await checkImportConsistency())

  console.log('6️⃣ Running TypeScript compilation...')
  validations.push(await checkTypeScriptCompilation())

  // Print results
  console.log('\n' + '='.repeat(60))
  console.log('📊 Validation Results:')
  console.log('='.repeat(60))

  let passed = 0
  let warned = 0
  let failed = 0

  validations.forEach((result) => {
    const emoji = result.status === 'pass' ? '✅' : result.status === 'warn' ? '⚠️' : '❌'
    console.log(`\n${emoji} ${result.category}: ${result.message}`)

    if (result.details && result.details.length > 0) {
      console.log('   Details:')
      result.details.forEach((detail) => {
        console.log(`   - ${detail}`)
      })
    }

    if (result.status === 'pass') passed++
    if (result.status === 'warn') warned++
    if (result.status === 'fail') failed++
  })

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('Summary:')
  console.log('='.repeat(60))
  console.log(`Passed: ${passed}`)
  console.log(`Warnings: ${warned}`)
  console.log(`Failed: ${failed}`)

  // Save report
  const reportPath = path.join(process.cwd(), 'scripts/migrate/validation-report.json')
  await fs.writeFile(
    reportPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        summary: { passed, warned, failed },
        results: validations
      },
      null,
      2
    )
  )

  console.log(`\n📄 Report saved to: ${reportPath}`)

  if (failed > 0) {
    console.log('\n❌ Validation failed. Please fix the issues above.')
    process.exit(1)
  } else if (warned > 0) {
    console.log('\n⚠️  Validation passed with warnings. Review warnings above.')
  } else {
    console.log('\n✅ All validations passed!')
  }
}

main().catch(console.error)
