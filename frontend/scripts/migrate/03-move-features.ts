#!/usr/bin/env tsx
/**
 * 03-move-features.ts
 * Moves features/ directory files to their new locations
 * Following the company standard structure (_source pattern)
 *
 * IMPORTANT: features/ folder should be COMPLETELY EMPTY after migration
 *
 * Usage: pnpm tsx scripts/migrate/03-move-features.ts [--dry-run] [--category <category>]
 */

import fs from 'fs/promises'
import path from 'path'
import { glob } from 'glob'

interface MoveOperation {
  from: string
  to: string
  category: string
  reason: string
}

async function ensureDirectoryExists(dirPath: string): Promise<void> {
  try {
    await fs.access(dirPath)
  } catch {
    await fs.mkdir(dirPath, { recursive: true })
  }
}

async function moveFile(
  from: string,
  to: string,
  dryRun: boolean
): Promise<{ success: boolean; message: string }> {
  try {
    if (dryRun) {
      return {
        success: true,
        message: `[DRY RUN] Would move: ${from} → ${to}`
      }
    }

    // Ensure target directory exists
    await ensureDirectoryExists(path.dirname(to))

    // Move the file/directory
    await fs.rename(from, to)

    return {
      success: true,
      message: `✅ Moved: ${from} → ${to}`
    }
  } catch (error) {
    return {
      success: false,
      message: `❌ Error moving ${from}: ${error}`
    }
  }
}

function generateMoveOperations(): MoveOperation[] {
  const operations: MoveOperation[] = []
  const srcBase = path.join(process.cwd(), 'src')

  // ==================== ADMIN ====================
  operations.push({
    from: path.join(srcBase, 'features/admin'),
    to: path.join(srcBase, 'app/admin/_source'),
    category: 'admin',
    reason: 'Admin-specific page components'
  })

  // ==================== CAMPAIGN ====================
  // Enterprise components
  operations.push({
    from: path.join(srcBase, 'features/campaign/components/enterprise'),
    to: path.join(srcBase, 'app/(user)/campaign/enterprise/_source/components'),
    category: 'campaign',
    reason: 'Enterprise campaign wizard components'
  })

  // Local components
  operations.push({
    from: path.join(srcBase, 'features/campaign/components/local'),
    to: path.join(srcBase, 'app/(user)/campaign/local/_source/components'),
    category: 'campaign',
    reason: 'Local campaign wizard components'
  })

  // Campaign layout
  operations.push({
    from: path.join(srcBase, 'features/campaign/components/campaign-layout'),
    to: path.join(srcBase, 'app/(user)/campaign/_source/components/campaign-layout'),
    category: 'campaign',
    reason: 'Shared campaign layout components'
  })

  // Media showcase
  operations.push({
    from: path.join(srcBase, 'features/campaign/components/media-showcase'),
    to: path.join(srcBase, 'app/(user)/campaign/_source/components/media-showcase'),
    category: 'campaign',
    reason: 'Media showcase components for campaigns'
  })

  // Campaign hooks → global hooks
  operations.push({
    from: path.join(srcBase, 'features/campaign/hooks'),
    to: path.join(srcBase, 'hooks/campaign'),
    category: 'campaign',
    reason: 'Campaign-related hooks (shared)'
  })

  // Campaign types → global types
  operations.push({
    from: path.join(srcBase, 'features/campaign/types'),
    to: path.join(srcBase, 'types/campaign'),
    category: 'campaign',
    reason: 'Campaign type definitions (shared)'
  })

  // Campaign utils → global utils
  operations.push({
    from: path.join(srcBase, 'features/campaign/utils'),
    to: path.join(srcBase, 'utils/campaign'),
    category: 'campaign',
    reason: 'Campaign utility functions (shared)'
  })

  // ==================== MAP ====================
  // Specialized components → domains (FIXED PATHS)
  operations.push({
    from: path.join(srcBase, 'features/map/components/specialized/media-list-map.tsx'),
    to: path.join(srcBase, 'domains/media/components/media-list-map.tsx'),
    category: 'map',
    reason: 'Media list map component (domain-specific)'
  })

  operations.push({
    from: path.join(srcBase, 'features/map/components/specialized/campaign-map.tsx'),
    to: path.join(srcBase, 'domains/campaign/components/campaign-map.tsx'),
    category: 'map',
    reason: 'Campaign map component (domain-specific)'
  })

  operations.push({
    from: path.join(srcBase, 'features/map/components/specialized/media-detail-map.tsx'),
    to: path.join(srcBase, 'domains/media/components/media-detail-map.tsx'),
    category: 'map',
    reason: 'Media detail map component (domain-specific)'
  })

  // Map common components → components/map
  operations.push({
    from: path.join(srcBase, 'features/map/components/core'),
    to: path.join(srcBase, 'components/map/core'),
    category: 'map',
    reason: 'Core Naver Map wrapper components'
  })

  operations.push({
    from: path.join(srcBase, 'features/map/components/base'),
    to: path.join(srcBase, 'components/map/base'),
    category: 'map',
    reason: 'Base map UI components'
  })

  operations.push({
    from: path.join(srcBase, 'features/map/components/composites'),
    to: path.join(srcBase, 'components/map/composites'),
    category: 'map',
    reason: 'Composite map components'
  })

  // Map context, types, hooks
  operations.push({
    from: path.join(srcBase, 'features/map/context'),
    to: path.join(srcBase, 'components/map/context'),
    category: 'map',
    reason: 'Map context providers'
  })

  operations.push({
    from: path.join(srcBase, 'features/map/types'),
    to: path.join(srcBase, 'components/map/types'),
    category: 'map',
    reason: 'Map type definitions'
  })

  operations.push({
    from: path.join(srcBase, 'features/map/hooks'),
    to: path.join(srcBase, 'components/map/hooks'),
    category: 'map',
    reason: 'Map custom hooks'
  })

  // ==================== MEDIA ====================
  operations.push({
    from: path.join(srcBase, 'features/media/components/media-card.tsx'),
    to: path.join(srcBase, 'domains/media/components/media-card.tsx'),
    category: 'media',
    reason: 'Media card component (domain-specific)'
  })

  operations.push({
    from: path.join(srcBase, 'features/media/components/location-filter.tsx'),
    to: path.join(srcBase, 'domains/media/components/location-filter.tsx'),
    category: 'media',
    reason: 'Location filter component (domain-specific)'
  })

  // Media hooks → domains/media
  operations.push({
    from: path.join(srcBase, 'features/media/hooks'),
    to: path.join(srcBase, 'domains/media/hooks'),
    category: 'media',
    reason: 'Media-related hooks'
  })

  // Media types → domains/media
  operations.push({
    from: path.join(srcBase, 'features/media/types'),
    to: path.join(srcBase, 'domains/media/types'),
    category: 'media',
    reason: 'Media type definitions'
  })

  // Media utils → domains/media
  operations.push({
    from: path.join(srcBase, 'features/media/utils'),
    to: path.join(srcBase, 'domains/media/utils'),
    category: 'media',
    reason: 'Media utility functions'
  })

  // ==================== HOME ====================
  operations.push({
    from: path.join(srcBase, 'features/home/components'),
    to: path.join(srcBase, 'app/_source/components/home'),
    category: 'home',
    reason: 'Home page components (app-level)'
  })

  // ==================== AUTH ====================
  operations.push({
    from: path.join(srcBase, 'features/auth/hooks'),
    to: path.join(srcBase, 'hooks/auth'),
    category: 'auth',
    reason: 'Auth hooks (global)'
  })

  operations.push({
    from: path.join(srcBase, 'features/auth/types'),
    to: path.join(srcBase, 'types/auth'),
    category: 'auth',
    reason: 'Auth type definitions (global)'
  })

  operations.push({
    from: path.join(srcBase, 'features/auth/utils'),
    to: path.join(srcBase, 'utils/auth'),
    category: 'auth',
    reason: 'Auth utility functions (global)'
  })

  operations.push({
    from: path.join(srcBase, 'features/auth/components'),
    to: path.join(srcBase, 'domains/auth/components'),
    category: 'auth',
    reason: 'Auth components (domain-specific)'
  })

  // ==================== USER ====================
  operations.push({
    from: path.join(srcBase, 'features/user/hooks'),
    to: path.join(srcBase, 'hooks/user'),
    category: 'user',
    reason: 'User hooks (global)'
  })

  operations.push({
    from: path.join(srcBase, 'features/user/types'),
    to: path.join(srcBase, 'types/user'),
    category: 'user',
    reason: 'User type definitions (global)'
  })

  operations.push({
    from: path.join(srcBase, 'features/user/utils'),
    to: path.join(srcBase, 'utils/user'),
    category: 'user',
    reason: 'User utility functions (global)'
  })

  operations.push({
    from: path.join(srcBase, 'features/user/components'),
    to: path.join(srcBase, 'domains/user/components'),
    category: 'user',
    reason: 'User components (domain-specific)'
  })

  return operations
}

async function checkRemainingFiles(): Promise<string[]> {
  const featuresPath = path.join(process.cwd(), 'src/features')

  try {
    const files = await glob('**/*', {
      cwd: featuresPath,
      ignore: ['**/index.ts', '**/*.md']
    })

    return files.filter(f => !f.includes('index.ts') && !f.endsWith('.md'))
  } catch {
    return []
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const categoryFilter = process.argv.includes('--category')
    ? process.argv[process.argv.indexOf('--category') + 1]
    : null

  console.log('📦 Features Migration Script')
  console.log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE'}`)
  if (categoryFilter) {
    console.log(`Category Filter: ${categoryFilter}`)
  }
  console.log()

  const operations = generateMoveOperations()
  const filteredOps = categoryFilter
    ? operations.filter(op => op.category === categoryFilter)
    : operations

  console.log(`📋 Found ${filteredOps.length} move operations\n`)

  let successful = 0
  let failed = 0

  for (const op of filteredOps) {
    console.log(`\n[${op.category}] ${op.reason}`)
    const result = await moveFile(op.from, op.to, dryRun)
    console.log(result.message)

    if (result.success) {
      successful++
    } else {
      failed++
    }
  }

  // Check for remaining files
  console.log('\n📂 Checking for remaining files in features/...')
  const remainingFiles = await checkRemainingFiles()

  if (remainingFiles.length > 0) {
    console.log(`\n⚠️  Warning: ${remainingFiles.length} files still remain in features/`)
    console.log('Files:')
    remainingFiles.slice(0, 10).forEach(f => console.log(`  - features/${f}`))
    if (remainingFiles.length > 10) {
      console.log(`  ... and ${remainingFiles.length - 10} more`)
    }
  } else {
    console.log('✅ No files remaining in features/ directory')
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Summary:')
  console.log('='.repeat(60))
  console.log(`Total operations: ${filteredOps.length}`)
  console.log(`Successful: ${successful}`)
  console.log(`Failed: ${failed}`)

  if (dryRun) {
    console.log('\n⚠️  This was a DRY RUN. No actual changes were made.')
    console.log('Run without --dry-run to apply changes.')
  } else {
    console.log('\n✅ Migration complete!')

    if (remainingFiles.length === 0) {
      console.log('\n🗑️  features/ directory is now empty and can be deleted:')
      console.log('   rm -rf src/features')
    }

    console.log('\n⚠️  Next steps:')
    console.log('1. Run import update script: pnpm tsx scripts/migrate/04-update-imports.ts')
    console.log('2. Run type checking: pnpm tsc --noEmit')
    console.log('3. Run tests: pnpm test')
  }

  // By category breakdown
  if (!categoryFilter) {
    console.log('\n📊 By Category:')
    const categories = [...new Set(operations.map(op => op.category))]
    categories.forEach(cat => {
      const count = operations.filter(op => op.category === cat).length
      console.log(`  ${cat}: ${count} operations`)
    })
  }
}

main().catch(console.error)
