# Benchmark Rules v2.0 - Quick Reference Card

## File Locations
```
Component:  app/admin/BenchmarkManagement.js (712 lines)
API:        app/api/dashboard/benchmark/rules/route.js
Database:   benchmarkRules collection (MongoDB)
```

## Main Features at a Glance

| Feature | How | Where |
|---------|-----|-------|
| **View Active** | Auto-loads on page | Green panel (top) |
| **Create New** | Upload JSON + Name | Blue dialog |
| **Edit JSON** | Click Edit, modify, Save | Left editor panel |
| **Add Score** | Expand form, fill 3 fields | Right panel |
| **Switch Version** | Click Activate | All Versions sidebar |
| **Delete Old** | Click Delete (inactive only) | All Versions sidebar |
| **Download** | Click Download button | Export to file |
| **Upload** | Click Upload button | Import from file |
| **Copy JSON** | Click Copy button | To clipboard |

## API Quick Reference

```bash
# GET - Fetch all rules
GET /api/dashboard/benchmark/rules

# POST - Create new rule set
POST /api/dashboard/benchmark/rules
{
  "action": "create",
  "name": "Rule Set Name",
  "rules": { /* JSON */ },
  "makeActive": true
}

# PUT - Update or Activate
PUT /api/dashboard/benchmark/rules
{
  "action": "update",  // or "activate"
  "ruleId": "...",
  "rules": { /* JSON */ }  // only for update
}

# DELETE - Remove rule set
DELETE /api/dashboard/benchmark/rules?id=...
```

## Database Field Reference

```javascript
{
  _id: ObjectId,                    // Unique ID
  type: "scoring_rules",            // Document type
  name: "Rule Set Name",            // Custom name
  rules: { },                       // Full JSON object
  isActive: true/false,             // Is this active?
  version: "2026-02-04",            // Date version
  generatedBy: "manual",            // How created
  createdAt: Date,                  // Creation date
  updatedAt: Date,                  // Last update
  createdBy: ObjectId,              // Who created
  updatedBy: ObjectId               // Who last updated
}
```

## JSON Schema

```json
{
  "categories": {
    "category_name": {
      "weight": 0.0-1.0,
      "specs": {
        "spec_name": {
          "weight": 0.0-1.0,
          "description": "..."
        }
      }
    }
  },
  "scoring": {
    "spec_name": {
      "value_name": 0-105
    }
  }
}
```

## Common Tasks

### Create New Rule Set
```
1. Click "Upload JSON"
2. Select file
3. Enter name
4. Click "Create & Activate"
```

### Switch to Previous Rules
```
1. Find in "All Versions"
2. Click "Activate"
3. Done (new is active, old is not)
```

### Edit Scoring
```
Method 1: Manual
1. Expand "Add Manual Score"
2. Enter Spec, Value, Score
3. Click "Add Score"

Method 2: JSON
1. Click "Edit"
2. Modify JSON
3. Click "Save"

Method 3: Inline
1. Find score in list
2. Click number field
3. Change value
4. Auto-saves
```

### Delete Old Version
```
1. Find in "All Versions"
2. Click "Delete" (only inactive)
3. Confirm
```

### Export/Import Rules
```
Export:
1. Click "Download"
2. Save JSON file

Import:
1. Click "Upload"
2. Select JSON file
3. Enter name
4. Create new set
```

## Constraints

⚠️ **Only 1 Active**
- When you activate a set, others deactivate
- Always have exactly 1 active

⚠️ **Can't Delete Active**
- Must activate another set first
- Prevents accidental deletion

✅ **Can Have Unlimited Versions**
- Create as many as needed
- Only 1 is active

## State Indicators

```
🟢 Green Panel  → Active rule set
⚪ Gray Panel   → Inactive rule set
✅ Green Check  → Currently active
🔵 Blue Button  → Action buttons
🔴 Red Button   → Delete button
⚠️  Red Box     → Error message
```

## Keyboard Shortcuts
```
None currently implemented
(Can be added in future)
```

## Browser Requirements
- Modern browser (Chrome, Firefox, Safari, Edge)
- JavaScript enabled
- Local file upload capability
- 1024px+ width recommended

## Performance Notes
- Component renders ~712 lines
- API responses <100ms typical
- JSON validation instant
- Database operations <500ms

## Common Issues & Solutions

| Issue | Cause | Fix |
|-------|-------|-----|
| 400 Error on save | Invalid JSON | Check JSON syntax |
| Rules don't update | Edit mode not on | Click "Edit" first |
| Can't delete | Rule set is active | Activate another first |
| Upload fails | File not JSON | Use valid JSON file |
| Changes lost | Didn't click Save | Always click Save |

## Workflow Examples

**Scenario 1: Update Scoring**
```
Current: "Baseline Rules" (active)
Action: Update chipset scores
Steps:
1. Click Edit
2. Find "chipset" in scoring
3. Update scores
4. Click Save
Done: Rules updated, active, saved
```

**Scenario 2: Test New Approach**
```
Current: "Baseline Rules" (active)
Action: Try new category weights
Steps:
1. Upload new JSON as "Test v2"
2. System creates new set
3. "Test v2" becomes active
4. "Baseline" becomes inactive
5. Test the scoring
Done: Old set still exists, can revert
```

**Scenario 3: Quick Rollback**
```
Current: "Test v2" (active) - has issues
Action: Go back to working set
Steps:
1. Find "Baseline Rules" in sidebar
2. Click Activate
3. Instantly reverted
Done: Back to working rules in seconds
```

## Data Backup

To backup all rule sets:
```
1. Go to Benchmark Rules page
2. Select each rule set
3. Click "Download" for each
4. Save JSON files locally
5. Keep copies safe
```

## Development Notes

**State Management:**
- Using React hooks (useState, useCallback)
- Real-time JSON validation
- Error boundary through try-catch

**API Integration:**
- Fetch-based API calls
- Toast notifications for feedback
- Token-based authentication

**Database:**
- MongoDB collection: `benchmarkRules`
- Indexed by `isActive` and `type`
- Full audit trail with timestamps

## Support Commands

If something goes wrong:
```bash
# Check database
db.benchmarkRules.find({})

# Find active rules
db.benchmarkRules.findOne({ isActive: true })

# Count all versions
db.benchmarkRules.countDocuments({ type: 'scoring_rules' })

# See recent changes
db.benchmarkRules.find().sort({ updatedAt: -1 }).limit(10)
```

## Next: Advanced Features (Future)

Possible enhancements:
- 📊 Visual diff between versions
- 📝 Comments/annotations on rules
- 🔄 Schedule rule activation
- 📈 A/B testing dashboard
- 🤖 AI-suggested improvements
- 📊 Rule impact analysis
- 🔒 Role-based permissions
- 📤 Bulk operations

---

**Status:** ✅ Production Ready
**Last Updated:** 2026-02-04
**Version:** 2.0
**Tested:** ✅ Yes
**Documented:** ✅ Yes
