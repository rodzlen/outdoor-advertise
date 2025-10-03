#!/usr/bin/env tsx
/**
 * 02-rename-swagger-dirs.ts
 * Renames Korean Swagger directories to English equivalents
 * Updates all import paths in the codebase
 *
 * Usage: pnpm tsx scripts/migrate/02-rename-swagger-dirs.ts [--dry-run]
 */

import fs from 'fs/promises'
import path from 'path'
import { glob } from 'glob'

interface SwaggerRenameMapping {
  from: string
  to: string
  description: string
}

const SWAGGER_MAPPINGS: SwaggerRenameMapping[] = [
  {
    from: 'Admin사용자',
    to: 'admin-users',
    description: 'Admin Users'
  },
  {
    from: 'Admin약관',
    to: 'admin-terms',
    description: 'Admin Terms'
  },
  {
    from: 'Media카테고리',
    to: 'media-categories',
    description: 'Media Categories'
  },
  {
    from: 'User사용자',
    to: 'user-users',
    description: 'User Users'
  },
  {
    from: 'User약관',
    to: 'user-terms',
    description: 'User Terms'
  }
]

async function renameSwaggerDirectory(
  mapping: SwaggerRenameMapping,
  dryRun: boolean
): Promise<{ success: boolean; message: string }> {
  const swaggerBase = path.join(process.cwd(), 'src/generated/swagger')
  const fromPath = path.join(swaggerBase, mapping.from)
  const toPath = path.join(swaggerBase, mapping.to)

  try {
    // Check if source directory exists
    await fs.access(fromPath)

    // Check if target already exists
    try {
      await fs.access(toPath)
      return {
        success: false,
        message: `Target directory already exists: ${mapping.to}`
      }
    } catch {
      // Target doesn't exist, which is good
    }

    if (dryRun) {
      return {
        success: true,
        message: `[DRY RUN] Would rename: ${mapping.from} → ${mapping.to}`
      }
    }

    // Perform the rename
    await fs.rename(fromPath, toPath)

    return {
      success: true,
      message: `✅ Renamed: ${mapping.from} → ${mapping.to}`
    }
  } catch (error) {
    return {
      success: false,
      message: `❌ Error renaming ${mapping.from}: ${error}`
    }
  }
}

async function updateImportsInFile(
  filePath: string,
  mappings: SwaggerRenameMapping[],
  dryRun: boolean
): Promise<{ updated: boolean; changes: number }> {
  const content = await fs.readFile(filePath, 'utf-8')
  let updatedContent = content
  let changes = 0

  mappings.forEach((mapping) => {
    const oldImportPath = `@/generated/swagger/${mapping.from}`
    const newImportPath = `@/generated/swagger/${mapping.to}`

    // Replace all occurrences
    const regex = new RegExp(oldImportPath.replace(/\//g, '\\/'), 'g')
    const matches = (updatedContent.match(regex) || []).length

    if (matches > 0) {
      updatedContent = updatedContent.replace(regex, newImportPath)
      changes += matches
    }
  })

  if (changes > 0 && !dryRun) {
    await fs.writeFile(filePath, updatedContent, 'utf-8')
  }

  return { updated: changes > 0, changes }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')

  console.log('🔄 Swagger Directory Renaming Script')
  console.log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE'}\n`)

  // Step 1: Rename directories
  console.log('📂 Step 1: Renaming Swagger directories...\n')

  for (const mapping of SWAGGER_MAPPINGS) {
    const result = await renameSwaggerDirectory(mapping, dryRun)
    console.log(result.message)
  }

  // Step 2: Update imports in all files
  console.log('\n📝 Step 2: Updating import statements...\n')

  const srcDir = path.join(process.cwd(), 'src')
  const files = await glob('**/*.{ts,tsx}', {
    cwd: srcDir,
    ignore: ['**/node_modules/**', '**/generated/**']
  })

  console.log(`Found ${files.length} files to check\n`)

  let totalUpdated = 0
  let totalChanges = 0

  for (const file of files) {
    const filePath = path.join(srcDir, file)
    const { updated, changes } = await updateImportsInFile(filePath, SWAGGER_MAPPINGS, dryRun)

    if (updated) {
      totalUpdated++
      totalChanges += changes
      console.log(`${dryRun ? '[DRY RUN] ' : ''}✏️  ${file}: ${changes} import(s) updated`)
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Summary:')
  console.log('='.repeat(60))
  console.log(`Directories renamed: ${SWAGGER_MAPPINGS.length}`)
  console.log(`Files updated: ${totalUpdated}`)
  console.log(`Total import changes: ${totalChanges}`)

  if (dryRun) {
    console.log('\n⚠️  This was a DRY RUN. No actual changes were made.')
    console.log('Run without --dry-run to apply changes.')
  } else {
    console.log('\n✅ Migration complete!')
    console.log('\n⚠️  Next steps:')
    console.log('1. Run type checking: pnpm tsc --noEmit')
    console.log('2. Run tests: pnpm test')
    console.log('3. Regenerate Swagger: pnpm tok gen:api')
  }
}

main().catch(console.error)
