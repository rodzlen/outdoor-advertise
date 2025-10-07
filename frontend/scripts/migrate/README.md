# Frontend Restructuring Migration Scripts

Automated migration scripts for restructuring the frontend codebase to follow TOKTOKHAN company standards.

## 📋 Overview

These scripts automate the migration process defined in [`docs/_development/frontend-restructuring-plan.md`](../../docs/_development/frontend-restructuring-plan.md).

## 🗂️ Files

- **`import-mapping.json`** - Source of truth for all import path mappings
- **`01-analyze-imports.ts`** - Analyzes current import patterns and generates risk assessment
- **`02-rename-swagger-dirs.ts`** - Renames Korean Swagger directories to English
- **`03-move-features.ts`** - Moves features/ files to their new locations
- **`04-update-imports.ts`** - Updates all import paths after file migrations
- **`05-validate.ts`** - Validates migration success (type checking, orphaned files, etc.)
- **`06-generate-report.ts`** - Generates comprehensive migration report

## 🚀 Quick Start

### Prerequisites

```bash
# Install dependencies (if not already installed)
pnpm install

# Make sure tsx is available
pnpm add -D tsx glob
```

### Run Full Migration

```bash
# 1. Analyze current imports (safe, read-only)
pnpm migrate:analyze

# 2. Preview changes with dry run
pnpm migrate:dry-run

# 3. Run actual migration
pnpm migrate:run

# 4. Validate results
pnpm migrate:validate

# 5. Generate report
pnpm migrate:report
```

## 📖 Detailed Usage

### Step 1: Analyze Imports

**Purpose:** Understand current import patterns and identify high-risk files.

```bash
pnpm tsx scripts/migrate/01-analyze-imports.ts
```

**Output:**
- `scripts/migrate/import-analysis-report.json`
- Console summary with risk assessment

**Risk Levels:**
- **High Risk (≥10 usages):** Changes will affect many files
- **Medium Risk (5-9 usages):** Moderate impact
- **Low Risk (<5 usages):** Minimal impact

### Step 2: Rename Swagger Directories

**Purpose:** Convert Korean Swagger directory names to English.

```bash
# Dry run (preview changes)
pnpm tsx scripts/migrate/02-rename-swagger-dirs.ts --dry-run

# Actual run
pnpm tsx scripts/migrate/02-rename-swagger-dirs.ts
```

**Changes:**
- `Admin사용자` → `admin-users`
- `Admin약관` → `admin-terms`
- `Media카테고리` → `media-categories`
- `User사용자` → `user-users`
- `User약관` → `user-terms`

### Step 3: Move Features

**Purpose:** Move features/ directory files to new locations following `_source` pattern.

```bash
# Dry run (preview changes)
pnpm tsx scripts/migrate/03-move-features.ts --dry-run

# Move all features
pnpm tsx scripts/migrate/03-move-features.ts

# Move specific category only
pnpm tsx scripts/migrate/03-move-features.ts --category campaign
```

**Categories:**
- `admin` - Admin-specific features
- `campaign` - Campaign wizard components
- `map` - Map components (split to domains)
- `media` - Media components (split to domains)

### Step 4: Update Imports

**Purpose:** Update all import paths to match new file locations.

```bash
# Dry run (preview changes)
pnpm tsx scripts/migrate/04-update-imports.ts --dry-run

# Actual run
pnpm tsx scripts/migrate/04-update-imports.ts

# Verbose mode (see all changes)
pnpm tsx scripts/migrate/04-update-imports.ts --verbose
```

**Output:**
- `scripts/migrate/import-update-report.json`
- Console summary with top changed files

### Step 5: Validate

**Purpose:** Verify migration success through multiple checks.

```bash
pnpm tsx scripts/migrate/05-validate.ts
```

**Validation Checks:**
1. ✅ Orphaned files (old features/ directory)
2. ✅ Invalid imports (deprecated paths)
3. ✅ Directory structure (all expected dirs exist)
4. ✅ Swagger directories (Korean→English)
5. ✅ Import consistency (statistics)
6. ✅ TypeScript compilation (tsc --noEmit)

**Output:**
- `scripts/migrate/validation-report.json`
- Console summary with pass/warn/fail counts

### Step 6: Generate Report

**Purpose:** Create comprehensive migration report combining all steps.

```bash
pnpm tsx scripts/migrate/06-generate-report.ts
```

**Output:**
- `scripts/migrate/MIGRATION_REPORT.md` - Human-readable report
- `scripts/migrate/migration-summary.json` - Machine-readable summary

## 🔧 Configuration

### Import Mapping

The `import-mapping.json` file is the source of truth for all migrations. It contains:

```json
{
  "mappings": {
    "features": { /* features/ → new locations */ },
    "components": { /* components/ → new locations */ },
    "lib": { /* lib/ → new locations */ },
    "swagger": { /* Korean → English */ }
  }
}
```

To add custom mappings, edit this file before running scripts.

## ⚠️ Important Notes

### Before Running

1. **Backup your code:**
   ```bash
   git checkout -b migration-backup
   git push origin migration-backup
   ```

2. **Create migration branch:**
   ```bash
   git checkout -b OOH-160-디자인-시스템-적용
   ```

3. **Ensure clean working directory:**
   ```bash
   git status  # Should show no uncommitted changes
   ```

### During Migration

1. **Always run dry-run first:**
   ```bash
   pnpm migrate:dry-run
   ```

2. **Run scripts in order:**
   - Scripts are numbered (01-06) for a reason
   - Each script depends on previous steps

3. **Check validation after each step:**
   - Run `pnpm tsc --noEmit` frequently
   - Fix type errors before proceeding

### After Migration

1. **Run tests:**
   ```bash
   pnpm test
   ```

2. **Run linter:**
   ```bash
   pnpm lint
   ```

3. **Manual testing:**
   - Test all major user flows
   - Verify campaign wizards
   - Check admin pages

4. **Clean up (if all tests pass):**
   ```bash
   rm -rf src/features
   rm -rf src/lib/api/services
   ```

## 🐛 Troubleshooting

### Script Fails with "File not found"

**Problem:** Source files don't exist at expected locations.

**Solution:**
1. Run `01-analyze-imports.ts` to see actual file locations
2. Update `import-mapping.json` if needed
3. Re-run the script

### TypeScript Compilation Errors

**Problem:** Import paths are incorrect after migration.

**Solution:**
1. Check `scripts/migrate/import-update-report.json` for update details
2. Manually fix remaining import paths
3. Run `pnpm tsc --noEmit` to verify

### Validation Warnings

**Problem:** Validation shows warnings but no failures.

**Solution:**
- Review warnings in `validation-report.json`
- Address warnings as needed (they're not blocking)

### "Already exists" Error

**Problem:** Target directory or file already exists.

**Solution:**
1. Check if previous migration partially completed
2. Either clean up existing files or adjust mappings
3. Re-run the script

## 📊 Migration Metrics

Expected changes based on analysis:

- **Total Files:** ~150
- **Features Imports:** 54 files affected
- **Lib/API Imports:** 5 files affected
- **Component Imports:** ~100+ files affected
- **Swagger Directories:** 5 renames
- **Total Import Changes:** ~200+

## 🔗 Related Documentation

- [Frontend Restructuring Plan](../../docs/_development/frontend-restructuring-plan.md) - Comprehensive migration plan
- [TOKTOKHAN next-app-init](https://github.com/TOKTOKHAN-DEV/next-app-init) - Company standard structure
- [Migration Report](./MIGRATION_REPORT.md) - Generated after migration

## 💡 Tips

1. **Use dry-run liberally:** It's safe and shows exactly what will happen
2. **Run one category at a time:** Use `--category` flag for incremental migration
3. **Keep validation report:** Useful for tracking progress and debugging
4. **Test frequently:** Don't wait until the end to test
5. **Document edge cases:** Update this README with any issues you encounter

## 🤝 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review the validation report for specific errors
3. Consult the main migration plan document
4. Ask the team for help

---

**Last Updated:** 2025-10-03
