# Quick Reference - Add Scores Form

## 🎯 New Form Layout

```
┌─────────────────────────────────────────────────────┐
│ Add Manual Score ▼                                  │
└─────────────────────────────────────────────────────┘
           ↓ (click to expand)
┌─────────────────────────────────────────────────────┐
│                                                     │
│  📋 Existing Specs:                                 │
│  ┌──────────┬──────────┬──────────┐                │
│  │ chipset  │ display  │   cpu    │                │
│  └──────────┴──────────┴──────────┘                │
│                                                     │
│  Spec Category                                      │
│  [_________________________]                         │
│                                                     │
│  ⚠️ Existing values in "display": (if applicable)   │
│  ┌──────────────────────────────┐                   │
│  │ tandem oled 5000 nits ✎      │                   │
│  │ amoled 3000 nits ✎           │                   │
│  └──────────────────────────────┘                   │
│  💡 Click to edit                                   │
│                                                     │
│  Value (Device Model)                               │
│  [_________________________]                         │
│                                                     │
│  Score (0-105)                                      │
│  [100] [Add]                                        │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 🔄 Workflow

### Add New Spec
```
1. Type spec name (or click blue button)
2. Type value
3. Type score
4. Click Add
↓
✅ Score added successfully
```

### Edit Existing Score
```
1. Click spec from blue box
2. Click value from yellow box
3. Change score number
4. Click Add
↓
✅ Score updated (not duplicate!)
```

### Prevent Mistakes
```
If you try to add duplicate:
❌ Error: "...already exists in display"
✓ Solution: Click value in yellow box to edit instead
```

---

## 🎨 Color Legend

| Color | Meaning | Action |
|-------|---------|--------|
| 🔵 Blue box | Existing specs | Click to select |
| 🟡 Yellow box | Existing values | Click to edit |
| ✅ Green "Save Rules" | Save changes | Click after adding |
| ❌ Error toast | Duplicate | Edit instead of add |

---

## 📋 Example: Add 4 Display Scores

```
Step 1:
  Spec: display
  Value: Tandem OLED 5000 nits 165Hz LTPO 4.0
  Score: 100
  ✅ Add

Step 2:
  [Click blue "display" button to auto-fill]
  Value: AMOLED 3000 nits 144Hz LTPO
  Score: 92
  ✅ Add

Step 3:
  [Click blue "display" again]
  Value: OLED 2000 nits 120Hz
  Score: 80
  ✅ Add

Step 4:
  [Click blue "display" again]
  Value: IPS LCD 120Hz 600 nits
  Score: 60
  ✅ Add

Then:
  ✅ Click "Save Rules" (green button at top)
```

---

## 🔧 Common Actions

| Action | Steps |
|--------|-------|
| **Add new spec** | Type in "Spec" field (new spec name) |
| **Use existing spec** | Click blue button with spec name |
| **See all values in spec** | Select spec → yellow box shows all |
| **Edit a score** | Click value in yellow → change score → Add |
| **Add new value to spec** | Select spec → type new value → Add |
| **Prevent duplicate** | Can't - form blocks it |
| **Clear & start over** | Refresh browser |
| **Save all changes** | Click green "Save Rules" |

---

## ✅ Before Saving

Checklist before clicking "Save Rules":
- [ ] All scores added?
- [ ] No error toasts shown?
- [ ] Form shows success for each add?
- [ ] Ready to save?

Then: **Click green "Save Rules" button at top**

---

## ❌ Errors & Solutions

| Error | Solution |
|-------|----------|
| "already exists" | Click value in yellow → edit score |
| "fill all fields" | Make sure Spec, Value, Score filled |
| Data not saving | Click "Save Rules" button (green) |
| Can't see form | Click "Add Manual Score" to expand |
| Can't see values | Select spec first (blue button) |

---

## 💡 Tips

- 🔵 Blue buttons = click them (faster than typing)
- 🟡 Yellow box = shows what's already there
- ✎ Pencil icon = click to edit value
- 📝 Always save with green "Save Rules"
- 🔄 Form prevents accidental duplicates

---

## 🎬 Visual Preview

### Empty Form (First Time)
```
📋 Existing Specs:
No specs yet - create the first one!

Spec: []
Value: []
Score: []
```

### With Existing Specs
```
📋 Existing Specs:
[chipset] [display] [cpu] [os]

Spec: display (after clicking)

⚠️ Existing values in "display":
[tandem oled 5000 nits ✎]
[amoled 3000 nits ✎]

Value: [OLED 2000 nits 120Hz]
Score: [80]
```

---

## 🎓 Learn More

[HOW_TO_ADD_SCORES_NEW.md](HOW_TO_ADD_SCORES_NEW.md) - Full guide with examples

