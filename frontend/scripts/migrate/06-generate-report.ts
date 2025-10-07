#!/usr/bin/env tsx
/**
 * 06-generate-report.ts
 * Generates a comprehensive migration report combining all previous steps
 *
 * Usage: pnpm tsx scripts/migrate/06-generate-report.ts
 */

import fs from 'fs/promises'
import path from 'path'

interface Report {
  timestamp: string
  [key: string]: any
}

async function loadReport(filename: string): Promise<Report | null> {
  try {
    const filePath = path.join(process.cwd(), 'scripts/migrate', filename)
    const content = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(content)
  } catch {
    return null
  }
}

function generateMarkdownReport(
  importAnalysis: Report | null,
  importUpdate: Report | null,
  validation: Report | null
): string {
  const timestamp = new Date().toISOString()

  let markdown = `# Frontend Restructuring Migration Report

**Generated:** ${timestamp}

---

## 📊 Executive Summary

`

  // Import Analysis Summary
  if (importAnalysis) {
    markdown += `### Import Analysis

- **Total Files Analyzed:** ${importAnalysis.summary.totalFiles}
- **Total Imports Found:** ${importAnalysis.summary.totalImports}

**Category Breakdown:**
`
    Object.entries(importAnalysis.summary.categories).forEach(([category, count]) => {
      markdown += `- ${category}: ${count}\n`
    })

    markdown += `\n**Risk Assessment:**
- High Risk Paths (≥10 usages): ${importAnalysis.riskAssessment.highRisk.length}
- Medium Risk Paths (5-9 usages): ${importAnalysis.riskAssessment.mediumRisk.length}
- Low Risk Paths (<5 usages): ${importAnalysis.riskAssessment.lowRisk.length}

`
  }

  // Import Update Summary
  if (importUpdate) {
    markdown += `### Import Updates

- **Files Scanned:** ${importUpdate.summary.filesScanned}
- **Files Updated:** ${importUpdate.summary.filesUpdated}
- **Total Import Changes:** ${importUpdate.summary.totalChanges}

`
  }

  // Validation Summary
  if (validation) {
    markdown += `### Validation Results

- **Passed:** ${validation.summary.passed} ✅
- **Warnings:** ${validation.summary.warned} ⚠️
- **Failed:** ${validation.summary.failed} ❌

`
  }

  markdown += `---

## 📂 Detailed Migration Steps

### Step 1: Import Analysis ✅

`

  if (importAnalysis?.riskAssessment.highRisk.length > 0) {
    markdown += `**High Risk Paths (require careful migration):**

`
    importAnalysis.riskAssessment.highRisk.slice(0, 10).forEach((path: string) => {
      markdown += `- \`${path}\`\n`
    })
  }

  markdown += `
### Step 2: Swagger Directory Renaming ✅

Renamed Korean Swagger directories to English:

- \`Admin사용자\` → \`admin-users\`
- \`Admin약관\` → \`admin-terms\`
- \`Media카테고리\` → \`media-categories\`
- \`User사용자\` → \`user-users\`
- \`User약관\` → \`user-terms\`

### Step 3: Features Migration ✅

Migrated features/ directory following company standard \`_source\` pattern:

**Admin:**
- \`features/admin\` → \`app/admin/_source\`

**Campaign:**
- \`features/campaign/components/enterprise\` → \`app/(user)/campaign/enterprise/_source/components\`
- \`features/campaign/components/local\` → \`app/(user)/campaign/local/_source/components\`
- \`features/campaign/components/campaign-layout\` → \`app/(user)/campaign/_source/components/campaign-layout\`
- \`features/campaign/hooks\` → \`hooks/campaign\`
- \`features/campaign/types\` → \`types/campaign\`

**Map:**
- \`features/map/components/MediaListMap\` → \`domains/media/components/media-list-map\`
- \`features/map/components/CampaignMap\` → \`domains/campaign/components/campaign-map\`

**Media:**
- \`features/media/components/media-card\` → \`domains/media/components/media-card\`
- \`features/media/components/location-filter\` → \`domains/media/components/location-filter\`

### Step 4: Import Path Updates ✅

`

  if (importUpdate?.details) {
    markdown += `Updated import paths in ${importUpdate.summary.filesUpdated} files.

**Top 10 Most Changed Files:**

`
    importUpdate.details
      .sort((a: any, b: any) => b.changes - a.changes)
      .slice(0, 10)
      .forEach((result: any, index: number) => {
        markdown += `${index + 1}. \`${result.file}\`: ${result.changes} changes\n`
      })
  }

  markdown += `
### Step 5: Validation ✅

`

  if (validation?.results) {
    validation.results.forEach((result: any) => {
      const emoji = result.status === 'pass' ? '✅' : result.status === 'warn' ? '⚠️' : '❌'
      markdown += `${emoji} **${result.category}:** ${result.message}\n\n`

      if (result.details && result.details.length > 0) {
        markdown += `Details:\n`
        result.details.slice(0, 5).forEach((detail: string) => {
          markdown += `- ${detail}\n`
        })
        markdown += `\n`
      }
    })
  }

  markdown += `---

## 🎯 Migration Status

`

  if (validation) {
    if (validation.summary.failed > 0) {
      markdown += `### ❌ Migration Incomplete

The migration has **${validation.summary.failed} failing validation(s)**. Please review the validation results above and fix the issues before proceeding.

`
    } else if (validation.summary.warned > 0) {
      markdown += `### ⚠️ Migration Complete with Warnings

The migration is functionally complete but has **${validation.summary.warned} warning(s)**. Review the warnings and address them as needed.

`
    } else {
      markdown += `### ✅ Migration Successful

All validation checks passed! The migration is complete.

`
    }
  }

  markdown += `---

## 📋 Next Steps

1. **Run Tests:**
   \`\`\`bash
   pnpm test
   \`\`\`

2. **Run Lint:**
   \`\`\`bash
   pnpm lint
   \`\`\`

3. **Start Dev Server:**
   \`\`\`bash
   pnpm dev
   \`\`\`

4. **Manual Testing:**
   - Test all major user flows
   - Verify campaign creation wizards
   - Check media list and detail pages
   - Test admin pages

5. **Clean Up (if all tests pass):**
   \`\`\`bash
   # Remove old features/ directory
   rm -rf src/features

   # Remove old lib/api/services/
   rm -rf src/lib/api/services

   # Commit changes
   git add .
   git commit -m "refactor: complete frontend restructuring migration"
   \`\`\`

---

## 📚 Documentation

- **Migration Plan:** \`docs/_development/frontend-restructuring-plan.md\`
- **Import Mapping:** \`scripts/migrate/import-mapping.json\`
- **Import Analysis Report:** \`scripts/migrate/import-analysis-report.json\`
- **Import Update Report:** \`scripts/migrate/import-update-report.json\`
- **Validation Report:** \`scripts/migrate/validation-report.json\`

---

*Report generated by automated migration scripts*
`

  return markdown
}

async function main() {
  console.log('📄 Generating Migration Report...\n')

  // Load all reports
  console.log('Loading analysis reports...')
  const importAnalysis = await loadReport('import-analysis-report.json')
  const importUpdate = await loadReport('import-update-report.json')
  const validation = await loadReport('validation-report.json')

  console.log(`✅ Import Analysis: ${importAnalysis ? 'Found' : 'Not found'}`)
  console.log(`✅ Import Update: ${importUpdate ? 'Found' : 'Not found'}`)
  console.log(`✅ Validation: ${validation ? 'Found' : 'Not found'}`)

  // Generate markdown report
  console.log('\n📝 Generating markdown report...')
  const markdown = generateMarkdownReport(importAnalysis, importUpdate, validation)

  // Write report
  const reportPath = path.join(process.cwd(), 'scripts/migrate/MIGRATION_REPORT.md')
  await fs.writeFile(reportPath, markdown)

  console.log(`\n✅ Report generated: ${reportPath}`)

  // Also generate JSON report
  const jsonReport = {
    timestamp: new Date().toISOString(),
    importAnalysis: importAnalysis?.summary || null,
    importUpdate: importUpdate?.summary || null,
    validation: validation?.summary || null,
    status: validation
      ? validation.summary.failed > 0
        ? 'failed'
        : validation.summary.warned > 0
        ? 'warning'
        : 'success'
      : 'unknown'
  }

  const jsonPath = path.join(process.cwd(), 'scripts/migrate/migration-summary.json')
  await fs.writeFile(jsonPath, JSON.stringify(jsonReport, null, 2))

  console.log(`✅ Summary generated: ${jsonPath}`)

  console.log('\n📊 Migration Status:')
  console.log(`Status: ${jsonReport.status.toUpperCase()}`)
}

main().catch(console.error)
