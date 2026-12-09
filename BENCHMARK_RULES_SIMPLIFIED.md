# Benchmark Rules Management - Simplified

## Changes Made

### ✅ Removed AI Functionality
- Removed AI generate section with prompt input
- Removed `Sparkles` icon import
- Removed `ToggleLeft`, `ToggleRight` icons (not needed)
- Removed AI state management (`aiPrompt`, `generatingAI`)
- Removed `handleAIGenerate` function
- Removed `toggleRuleActive` function for manual toggling

### ✅ Fixed API Method
Changed from **POST** to **PUT** for saving rules:
```javascript
// Before (400 error)
fetch('/api/dashboard/benchmark/rules', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ rules: parsedRules })
});

// After (works correctly)
fetch('/api/dashboard/benchmark/rules', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ rules: parsedRules })
});
```

### ✅ Kept Features
1. **JSON Upload** - Upload JSON files directly
2. **JSON Editor** - Edit rules in JSON text area
3. **Download** - Export current rules as JSON
4. **Copy to Clipboard** - Quick copy functionality
5. **Manual Score Entry** - Add individual scores manually
6. **Edit/View Scores** - Expand/collapse categories and scoring values
7. **Delete Scores** - Remove specific scoring entries
8. **History View** - See update history

## How to Use

### 1. Upload JSON File
1. Click "Upload JSON" button
2. Select your JSON file with benchmark rules
3. File is validated automatically
4. Click "Edit" and then "Save"

### 2. Manual Entry
1. Expand "Add Manual Score" section
2. Fill in: Category, Spec, Value, Score
3. Click "Add Score"
4. Changes reflected in JSON editor
5. Save when complete

### 3. Edit Existing Values
1. Click "Edit" to enable editing
2. Expand categories to see spec weights
3. Expand "Scoring Values" to modify individual scores
4. Changes auto-sync to JSON text area
5. Click "Save" to persist

## Why PUT Instead of POST?
- **POST** endpoint expects `userInput` and `modelId` (for AI generation)
- **PUT** endpoint accepts direct `rules` object (for manual/direct updates)
- Your JSON is being uploaded directly, not AI-generated

## Required JSON Structure
```json
{
  "categories": {
    "category_name": {
      "weight": 0.25,
      "specs": {
        "spec_name": {
          "weight": 0.4,
          "description": "..."
        }
      }
    }
  },
  "scoring": {
    "spec_name": {
      "value_key": 100,
      "another_value": 95
    }
  }
}
```

## Files Modified
- `app/admin/BenchmarkManagement.js` - Simplified component

## Status
✅ Component now works with JSON upload + manual entry
✅ No more AI errors
✅ 400 error resolved by using PUT method
