# How to Add Scores - NEW FEATURES

## ✨ What's New

The **Manual Score Form** now shows you:
- ✅ **List of all existing specs** (chipset, display, cpu, etc.)
- ✅ **Existing values within each spec** (what's already been added)
- ✅ **Quick-click to select** specs and values
- ✅ **Duplicate prevention** (won't let you add same value twice)
- ✅ **Edit existing values** by clicking them

---

## 🎯 Step-by-Step Guide

### Step 1: Open the Form

Click **"Add Manual Score"** button (blue, with + icon)

```
┌─────────────────────────────────┐
│  Add Manual Score ▼             │  ← Click this
└─────────────────────────────────┘
```

### Step 2: See Existing Specs

The form expands and shows:

```
📋 Existing Specs:
┌──────────┬──────────┬──────────┐
│ chipset  │ display  │   cpu    │  ← Click to select
└──────────┴──────────┴──────────┘
```

### Step 3: Choose or Create Spec

**Option A - Click existing:**
- Click any spec in the blue box
- It fills in the "Spec Category" field

**Option B - Type new:**
- Type a new spec name (e.g., "ram", "battery", "camera")

### Step 4: View Existing Values

If you chose an existing spec, you'll see:

```
⚠️ Existing values in "display":

┌──────────────────────────────────────────────┐
│  tandem oled 5000 nits 165hz ltpo 4.0 ✎     │
│  amoled 3000 nits 144hz ltpo ✎              │
│  oled 2000 nits 120hz ✎                     │
└──────────────────────────────────────────────┘

💡 Click an existing value to edit it,
   or enter a new one below
```

### Step 5: Add or Edit

**To add NEW value:**
- Leave it unchanged, just type new value below

**To EDIT existing value:**
- Click it (shows ✎ pencil icon)
- It fills the Value field
- Just change the score and click "Add"

### Step 6: Fill Score

Enter the score (0-105):

```
Score (0-105)
[100]  ← Type score here
```

### Step 7: Click Add

```
┌────────────────┐
│ + Add          │  ← Click
└────────────────┘
```

**Result:** 
- ✅ If new: "Score added successfully"
- ✅ If edit: "Score added successfully" (updates existing)
- ❌ If duplicate: "... already exists in display. Edit the existing entry instead."

---

## 📋 Complete Example

Let's add all display specs:

### Round 1: First Entry
```
Existing Specs:
[show none - first time]

Spec: display
Value: Tandem OLED 5000 nits 165Hz LTPO 4.0
Score: 100
Click: Add ✅
```

### Round 2: Second Entry
```
Existing Specs:
[ display ]  ← Click to auto-select

Spec: display (auto-filled)

⚠️ Existing values in "display":
[tandem oled 5000 nits 165hz ltpo 4.0 ✎]  ← Shows first entry

Value: AMOLED 3000 nits 144Hz LTPO
Score: 92
Click: Add ✅
```

### Round 3: Third Entry
```
Existing Specs:
[ display ]  ← Click again

⚠️ Existing values in "display":
[tandem oled 5000 nits 165hz ltpo 4.0 ✎]
[amoled 3000 nits 144hz ltpo ✎]

Value: OLED 2000 nits 120Hz
Score: 80
Click: Add ✅
```

### Round 4: Fourth Entry
```
⚠️ Existing values in "display":
[tandem oled 5000 nits 165hz ltpo 4.0 ✎]
[amoled 3000 nits 144hz ltpo ✎]
[oled 2000 nits 120hz ✎]

Value: IPS LCD 120Hz 600 nits
Score: 60
Click: Add ✅
```

---

## 🔄 To Edit Existing Score

1. Click "Add Manual Score" to open
2. Select spec from blue box: **[display]**
3. In yellow warning box, click the value you want to edit
4. Change the score number
5. Click "Add" to save

**Result:** Score updated (not added as duplicate)

---

## 🚫 What Won't Let You Add

These will show error: ❌

```
❌ "tandem oled 5000 nits 165hz ltpo 4.0" already exists in display
   → Edit the existing entry instead

❌ Blank fields
   → Please fill all fields

❌ Invalid JSON
   → Make sure JSON is valid
```

---

## 💡 Pro Tips

| Tip | Benefit |
|-----|---------|
| Click existing spec button | Faster than typing |
| Click existing value | Easier to edit/update |
| Use consistent naming | Avoid duplicates |
| Add all variants first | Then compare scores |
| Check yellow warning | Know what's there |

---

## 📊 After Adding

Your JSON will look like:

```json
{
  "scoring": {
    "display": {
      "tandem oled 5000 nits 165hz ltpo 4.0": 100,
      "amoled 3000 nits 144hz ltpo": 92,
      "oled 2000 nits 120hz": 80,
      "ips lcd 120hz 600 nits": 60
    }
  }
}
```

Values are **automatically converted to lowercase** for consistency.

---

## ✅ Complete Workflow

```
1. Open Benchmark Rules (Admin)
2. Click "Add Manual Score"
3. Click [display] from existing specs
4. See existing values in yellow box
5. Type new value: "IPS LCD 120Hz 600 nits"
6. Type score: 60
7. Click Add ✅
8. See success toast: "Score added successfully"
9. Repeat for other specs
10. Click "Save Rules" (green button at top)
11. Done! 🎉
```

---

## ❓ FAQ

**Q: Can I add the same value twice?**  
A: No! You'll get error: "...already exists in display. Edit the existing entry instead."

**Q: How do I change an existing score?**  
A: Click the value in yellow box → change score → click Add

**Q: What if I want a new spec type?**  
A: Just type it in "Spec Category" (it won't appear in blue box until you add first value)

**Q: Can I see all values?**  
A: Yes! Scroll to "Scoring Values" section at bottom - shows all with scores

**Q: Do I need to click "Save Rules"?**  
A: YES! Always click green "Save Rules" button after adding

**Q: Where do the blue spec buttons come from?**  
A: From existing specs in your current active rule set

