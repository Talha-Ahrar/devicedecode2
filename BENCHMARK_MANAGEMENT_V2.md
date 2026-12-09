# Benchmark Rules Management v2.0

## Overview
Complete rebuild of the BenchmarkManagement component with full CRUD operations for managing multiple benchmark rule sets. Only one rule set can be active at a time.

## Key Features

### ✅ Multiple Rule Sets
- Create, read, update, delete rule sets
- View all versions with timestamps
- Switch between active rule sets instantly
- Prevents deletion of active rule sets

### ✅ JSON Upload & Download
- Upload JSON files as new rule sets
- Download current rules as JSON
- JSON validation before save
- Copy to clipboard functionality

### ✅ Manual Entry
- Add individual scores without editing JSON
- Edit existing scores inline
- Delete specific score entries
- Real-time JSON sync

### ✅ Rule Set Management
- **Create**: Upload new JSON or create from scratch
- **Activate**: Switch active rule set (deactivates previous)
- **Edit**: Update rules in the active set
- **Delete**: Remove inactive rule sets
- **History**: View all versions with metadata

## UI Components

### 1. Header Section
- Refresh, Copy, Download, Upload buttons
- Quick access to all functions

### 2. Active Rule Set Panel (Green)
- Shows currently active rule set
- Name, update date, and status
- Edit/Save buttons for active modifications

### 3. All Versions Panel (Right sidebar)
- List of all rule set versions
- Activate button for inactive sets
- Delete button for non-active sets
- Shows dates and active status

### 4. New Rule Set Dialog (Blue)
- Triggered after JSON upload
- Enter name for new rule set
- Create & Activate button
- Cancel option

### 5. JSON Editor
- Full text editor for manual JSON editing
- Syntax validation with error display
- Enable/disable based on edit mode
- Real-time validation

### 6. Tools Panel
- Add Manual Score (expandable form)
- Categories Overview (expandable with weights)
- Scoring Values (expandable with inline edit/delete)

## Data Structure

```json
{
  "categories": {
    "performance": {
      "weight": 0.35,
      "specs": {
        "chipset": { "weight": 0.40, "description": "..." },
        "cpu": { "weight": 0.25, "description": "..." },
        ...
      }
    },
    ...
  },
  "scoring": {
    "chipset": {
      "snapdragon 8 elite gen 5": 100,
      "apple a19 pro": 100,
      ...
    },
    ...
  }
}
```

## API Endpoints

### GET /api/dashboard/benchmark/rules
Returns all rule sets and currently active one.

**Response:**
```json
{
  "success": true,
  "data": {
    "currentRules": { /* active rule set */ },
    "allRules": [ /* all rule sets */ ]
  }
}
```

### POST /api/dashboard/benchmark/rules
Create new rule set.

**Body:**
```json
{
  "action": "create",
  "name": "Rule Set Name",
  "rules": { /* JSON rules */ },
  "makeActive": true
}
```

### PUT /api/dashboard/benchmark/rules
Update or activate rule sets.

**Body for Update:**
```json
{
  "action": "update",
  "ruleId": "ObjectId",
  "rules": { /* updated JSON */ }
}
```

**Body for Activate:**
```json
{
  "action": "activate",
  "ruleId": "ObjectId"
}
```

### DELETE /api/dashboard/benchmark/rules?id=ObjectId
Delete a rule set (cannot delete active).

## Database Schema

```javascript
{
  _id: ObjectId,
  type: "scoring_rules",
  name: "Rule Set Name",
  rules: { /* full JSON object */ },
  isActive: true/false,
  version: "2026-02-04",
  generatedBy: "manual",
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  updatedBy: ObjectId
}
```

## User Workflow

### Creating New Rule Set
1. Click "Upload JSON" button
2. Select JSON file
3. File auto-validates
4. "Create New Rule Set" dialog appears
5. Enter name
6. Click "Create & Activate"
7. New rule set becomes active

### Editing Current Rules
1. Click "Edit" on active rule set panel
2. Modify JSON or use manual entry
3. Click "Save"
4. Changes update only current active set

### Switching Rule Sets
1. In "All Versions" panel, find target rule set
2. Click "Activate" button
3. Selected set becomes active (previous deactivated)
4. JSON updates automatically

### Deleting Rule Set
1. In "All Versions" panel, click "Delete" on inactive set
2. Confirm deletion
3. Rule set removed (cannot delete active)

### Adding Individual Scores
1. Expand "Add Manual Score" section
2. Enter Spec, Value, Score
3. Click "Add Score"
4. Score added to JSON
5. JSON reflects changes

## Features

✅ Multiple concurrent rule sets
✅ Only one active at a time
✅ Full CRUD operations
✅ JSON upload/download
✅ Manual score entry
✅ Inline editing
✅ Version history
✅ Timestamp tracking
✅ User attribution
✅ Validation before save
✅ Prevents active deletion
✅ Real-time sync

## Files Modified
- `app/admin/BenchmarkManagement.js` - Complete rewrite
- `app/api/dashboard/benchmark/rules/route.js` - Updated POST, PUT, DELETE

## Status
✅ Component complete and functional
✅ API endpoints updated
✅ Database schema compatible
✅ Ready for deployment
