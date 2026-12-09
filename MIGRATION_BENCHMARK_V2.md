# Migration Guide: Benchmark Rules v1 → v2

## What Changed

### Old System
- Single rule set
- POST to create (AI only)
- Limited editing
- No version history

### New System  
- Multiple rule sets (versions)
- Only 1 active at a time
- Full CRUD (Create, Read, Update, Delete)
- Complete version history
- Any user can create/manage

## Database Compatibility

### Existing Data
Your current rule set in `benchmarkRules` collection will continue to work:
- The GET endpoint finds `isActive: true` rule set
- Existing data is NOT migrated automatically
- You can keep using old data or upload new JSON

### New Fields Added
- `name`: Rule set name (optional, defaults to 'Unnamed')
- `isActive`: Boolean (true for active, false for inactive)
- `updatedBy`: Tracks who last modified

## Migration Steps

### Step 1: Access the New Interface
1. Navigate to Admin → Benchmark Rules
2. You'll see your existing active rule set loaded
3. Panel shows "Active Rule Set" in green

### Step 2: Create New Versions (Optional)
1. Click "Upload JSON" with new benchmark data
2. Give it a meaningful name like "AI Phones 2026" or "Premium Devices"
3. Click "Create & Activate"
4. New rule set becomes active
5. Old rule set still exists (can reactivate later)

### Step 3: Manage Multiple Versions
1. View "All Versions" panel on right
2. See all your rule sets with dates
3. Click "Activate" to switch between versions
4. Click "Delete" to remove old versions

### Step 4: Edit Rules
- Edit JSON directly in text editor
- Or use "Add Manual Score" form
- Changes auto-sync
- Click "Save" to persist

## Backward Compatibility

✅ **Fully Compatible**
- Existing API consumers see same structure
- GET endpoint returns active rule set same as before
- No breaking changes for benchmark scoring system

## Benefits of New System

1. **Version Control**: Keep multiple rule set versions
2. **A/B Testing**: Switch rule sets to test scoring changes
3. **Rollback**: Reactivate old rule set if new one has issues
4. **Audit Trail**: See who changed what and when
5. **Flexibility**: Create rule sets for different device categories
6. **No Data Loss**: All versions preserved in database

## Example Workflow

```
Timeline:
Feb 1: Create "Baseline Rules" → Active
Feb 4: Create "AI Enhancement" → Active (Baseline deactivated)
Feb 5: Create "Gaming Focus" → Active (AI Enhancement deactivated)
Feb 6: Reactivate "Baseline Rules" → Active (Gaming Focus deactivated)
Feb 7: Delete "Gaming Focus" (inactive, so can delete)
```

## API Changes

### No Breaking Changes
```javascript
// GET still returns active rule set
GET /api/dashboard/benchmark/rules
→ returns { currentRules: {...}, allRules: [...] }

// POST now supports rule set creation
POST /api/dashboard/benchmark/rules
→ { action: 'create', name: '...', rules: {...} }

// PUT now supports activate & update
PUT /api/dashboard/benchmark/rules
→ { action: 'update'|'activate', ... }

// DELETE new capability
DELETE /api/dashboard/benchmark/rules?id=...
→ Deletes inactive rule sets
```

## Important Notes

⚠️ **Cannot Delete Active Rule Set**
- Must activate another rule set first
- Prevents accidental data loss
- System always has at least 1 active rule set

⚠️ **Only 1 Can Be Active**
- When you activate a rule set, others are deactivated
- This ensures single source of truth for scoring

✅ **All Changes Tracked**
- `createdBy`, `updatedBy`, `createdAt`, `updatedAt` stored
- See who made changes and when
- Full audit trail in database

## Testing New System

1. **Create Rule Set**
   ```
   Upload your new JSON with updated scoring
   Name it "Test v2"
   Click Create & Activate
   ```

2. **View Versions**
   ```
   See both old and new in "All Versions" panel
   Old is inactive
   New is active (green highlight)
   ```

3. **Switch Back**
   ```
   Click "Activate" on old rule set
   Old becomes active
   New becomes inactive
   ```

4. **Clean Up**
   ```
   Delete test versions
   Keep production-ready ones
   ```

## Support

If you encounter issues:
1. Check browser console for errors
2. Verify JSON format is valid
3. Ensure rule set name is not empty
4. Check that active rule set is not deleted

## Next Steps

1. Test the new interface in development
2. Create your updated benchmark rule sets
3. Switch between versions as needed
4. Delete old/unused versions to keep database clean
5. Monitor scoring system with new rules in production
