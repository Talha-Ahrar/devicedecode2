# Benchmark Management v2.0 - Visual Guide

## UI Layout

```
┌─────────────────────────────────────────────────────────────┐
│  [Refresh] [Copy] [Download] [Upload JSON]                  │
│  Benchmark Rules Management                                 │
│  Manage multiple rule sets, only one active at a time       │
└─────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────┐  ┌──────────────────┐
│  ✅ Active Rule Set (Green Panel)       │  │ All Versions     │
│  Name: AI Phones 2026                   │  │ (Right Sidebar)  │
│  Updated: 2026-02-04 09:30              │  │                  │
│  [Edit] or [Save]                       │  │ 1. AI Phones...  │
└────────────────────────────────────────┘  │    ✅ Active     │
                                             │                  │
     Create New Rule Set (Blue Dialog)      │ 2. Baseline...   │
     [X Name Input Field]                   │    [Activate]    │
     [Create & Activate] [Cancel]           │    [Delete]      │
                                             │                  │
┌────────────────────────────────────────┐  │ 3. Premium...    │
│ JSON Format Reference                   │  │    [Activate]    │
│ { categories: {...}, scoring: {...} }   │  │    [Delete]      │
└────────────────────────────────────────┘  └──────────────────┘

┌──────────────────────────┐  ┌────────────────────────────────┐
│  JSON Editor             │  │  Tools & Management            │
│                          │  │                                │
│  [Full Text Area]        │  │  📊 Add Manual Score          │
│  - View/Edit JSON        │  │  [Spec] [Value] [Score]       │
│  - Full Syntax           │  │  [+ Add Score]                │
│  - With Validation       │  │                                │
│  - Error Display         │  │  📁 Categories               │
│                          │  │  [Performance ▼]             │
│                          │  │   chipset: 0.40               │
│                          │  │   cpu: 0.25                   │
│                          │  │   gpu: 0.20                   │
│                          │  │  [Camera ▼]                  │
│                          │  │   mainCamera: 0.50            │
│                          │  │                                │
│                          │  │  📊 Scoring Values           │
│                          │  │  [chipset ▼]                 │
│                          │  │   Snapdragon 8 Elite: 100 [X] │
│                          │  │   Apple A19 Pro: 100 [X]      │
│                          │  │   MediaTek 9500: 98 [X]       │
└──────────────────────────┘  └────────────────────────────────┘
```

## Workflow Diagrams

### Creating New Rule Set

```
┌─────────────────┐
│ Click Upload    │
│ JSON Button     │
└────────┬────────┘
         ▼
┌─────────────────────────┐
│ Select JSON File        │
│ (From Computer)         │
└────────┬────────────────┘
         ▼
┌─────────────────────────┐
│ Auto-Validates JSON     │
│ Shows Success Toast     │
└────────┬────────────────┘
         ▼
┌─────────────────────────┐
│ "Create New Rule Set"   │
│ Dialog Appears (Blue)   │
└────────┬────────────────┘
         ▼
┌─────────────────────────┐
│ Enter Rule Set Name     │
│ e.g., "AI Phones 2026"  │
└────────┬────────────────┘
         ▼
┌─────────────────────────┐
│ Click "Create & Activate"
└────────┬────────────────┘
         ▼
┌─────────────────────────┐
│ ✅ New rule set active  │
│ ✅ Previous deactivated │
│ ✅ Both in history      │
└─────────────────────────┘
```

### Switching Between Rule Sets

```
┌────────────────────┐
│ All Versions Panel │
│ (Right Sidebar)    │
└─────┬──────────────┘
      ▼
┌────────────────────┐
│ Find Old Rule Set  │
│ (Marked Inactive)  │
└─────┬──────────────┘
      ▼
┌────────────────────┐
│ Click "Activate"   │
└─────┬──────────────┘
      ▼
┌────────────────────┐
│ ✅ Old becomes     │
│    active (green)  │
│ ✅ Current becomes │
│    inactive        │
│ ✅ JSON updates    │
└────────────────────┘
```

### Editing Rules

```
Method 1: JSON Editor
┌──────────────────────┐
│ Click "Edit" Button  │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ Edit JSON Text Area  │
│ - Modify directly    │
│ - Real-time validate │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ Click "Save"         │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ ✅ Changes saved     │
└──────────────────────┘

Method 2: Manual Score Entry
┌──────────────────────┐
│ Expand "Add Manual   │
│ Score" Section       │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ Fill 3 Fields:       │
│ - Spec (e.g., cpu)   │
│ - Value (e.g., 4.6GHz)
│ - Score (e.g., 98)   │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ Click "Add Score"    │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ ✅ Added to scoring  │
│ ✅ JSON syncs        │
│ ✅ Shows in list     │
└──────────────────────┘

Method 3: Inline Editing
┌──────────────────────┐
│ Find score in list   │
│ under "Scoring Values"
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ Click number field   │
│ Change value         │
└──────┬───────────────┘
       ▼
┌──────────────────────┐
│ ✅ Instantly updated │
│ ✅ Shows in JSON     │
└──────────────────────┘
```

## Data Flow

```
User Interface
     ▼
     ▼
Component State (React)
┌─────────────────────────────────┐
│ currentRules                    │
│ allRulesList                    │
│ jsonInput                       │
│ editMode                        │
│ selectedRuleId                  │
└────────────┬────────────────────┘
             ▼
             ▼
        API Calls
        ┌────────────────────┐
        │ GET (fetch all)    │
        │ POST (create new)  │
        │ PUT (update/act)   │
        │ DELETE (remove)    │
        └────────┬───────────┘
                 ▼
                 ▼
        MongoDB Database
        ┌────────────────────┐
        │ benchmarkRules     │
        │ Collection         │
        │ Multiple Docs      │
        │ Only 1 isActive    │
        └────────────────────┘
```

## State Management

```
currentRules
├─ _id: ObjectId
├─ name: string
├─ rules: { categories, scoring }
├─ isActive: boolean
├─ updatedAt: Date
└─ updatedBy: ObjectId

allRulesList
├─ [0] { _id, name, isActive, ... }
├─ [1] { _id, name, isActive, ... }
└─ [2] { _id, name, isActive, ... }

UI State
├─ jsonInput: string (JSON text)
├─ editMode: boolean
├─ showNewRuleSet: boolean
├─ selectedRuleId: ObjectId
└─ expandedCategories: Set
```

## Color Scheme

```
🟢 Green (Active)
   Panel: bg-green-50, border-green-200
   Text: text-green-900
   Button: bg-green-600

🔵 Blue (Actions)
   Panel: bg-blue-50, border-blue-300
   Text: text-blue-900
   Button: bg-blue-600

⚪ Gray (Default/Inactive)
   Panel: bg-gray-50, border-gray-200
   Text: text-gray-600
   Button: text-gray-600

🔴 Red (Delete/Error)
   Button: text-red-600
   Error: bg-red-50, border-red-200
```

## Icons Used

```
✅ CheckCircle     → Active indicator
🔄 RefreshCw      → Reload data
📋 Copy           → Copy to clipboard
⬇️  Download       → Export JSON
⬆️  Upload        → Import JSON
✏️  Edit          → Enable editing
💾 Save           → Persist changes
❌ X              → Cancel/Close
🗑️  Trash2        → Delete
➕ Plus           → Add item
⬇️  ChevronDown   → Collapse
⬆️  ChevronUp     → Expand
👁️  Eye           → Activate
📁 FileJson       → JSON icon
🔀 GitBranch      → Versions
⏳ Calendar       → Dates
🔍 AlertCircle    → Error
```

## Button Actions

```
Primary Actions (Green)
┌──────────────────┐
│ ✅ Save          │ → Save current rule set
│ ✅ Create & Act  │ → Create and activate new
└──────────────────┘

Secondary Actions (Blue)
┌──────────────────┐
│ 🔵 Edit          │ → Enable edit mode
│ 🔵 Add Score     │ → Add score entry
│ 🔵 Activate      │ → Switch to this version
└──────────────────┘

Tertiary Actions (Gray)
┌──────────────────┐
│ ⚪ Copy          │ → Copy JSON
│ ⚪ Download      │ → Export file
│ ⚪ Upload        │ → Import file
│ ⚪ Refresh       │ → Reload data
└──────────────────┘

Destructive Actions (Red)
┌──────────────────┐
│ 🔴 Delete        │ → Remove rule set
│ 🔴 Cancel        │ → Discard changes
└──────────────────┘
```

## Error Handling

```
Invalid JSON
├─ Shows: Red border on textarea
├─ Shows: Error message in red box
├─ Shows: Save button disabled
└─ Shows: Tooltip with parse error

Cannot Delete Active
├─ Shows: Delete button disabled (opacity-50)
├─ Shows: Tooltip "Cannot delete active"
└─ Shows: Must activate another first

Network Error
├─ Shows: Toast error message (top right)
├─ Shows: Retry option
└─ Shows: Check network/server

Empty Required Field
├─ Shows: Toast warning
├─ Example: "Please enter rule set name"
└─ Field border highlights
```

## Responsive Design

```
Desktop (lg): 7xl max-width
├─ 2-column layout
├─ Sidebar on right
└─ Full features

Tablet (lg down): 1 column
├─ Stacked layout
├─ Sidebar below editor
└─ All features visible

Mobile: Would stack further
├─ Full width
├─ Scrollable sections
└─ Touch-friendly buttons
```

This covers the complete visual design and workflow of the new Benchmark Management system!
