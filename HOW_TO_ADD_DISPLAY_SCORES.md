# How to Add Display Scores to Benchmark Rules

## Quick Steps

### Method 1: Using Manual Score Form (Recommended)

1. **Open Admin → Benchmark Rules**

2. **Click "Add Manual Score"** (blue button with + icon)

3. **Fill in the form:**
   ```
   Spec:  display
   Value: Tandem OLED 5000 nits 165Hz LTPO 4.0
   Score: 100
   ```

4. **Click "Add"** button

5. **Repeat for each display type:**

   ```
   Spec:  display
   Value: AMOLED 3000 nits 144Hz LTPO
   Score: 92
   
   Spec:  display
   Value: OLED 2000 nits 120Hz
   Score: 80
   
   Spec:  display
   Value: IPS LCD 120Hz 600 nits
   Score: 60
   ```

6. **Click "Save Rules"** (green button at top)

---

## What Gets Added

After adding those scores, your JSON will have:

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

---

## Method 2: Direct JSON Editing

1. **Click "Edit"** on the Active Rule Set

2. **Find the `"scoring"` section** in JSON

3. **Add display scores:**

```json
"scoring": {
  "display": {
    "tandem oled 5000 nits 165hz ltpo 4.0": 100,
    "amoled 3000 nits 144hz ltpo": 92,
    "oled 2000 nits 120hz": 80,
    "ips lcd 120hz 600 nits": 60
  }
}
```

4. **Click "Save"** (green button)

---

## View Active/Inactive Status

**Right sidebar shows all rule sets with status badges:**

- 🟢 **ACTIVE** (green) - Currently in use for device scoring
- ⚫ **INACTIVE** (gray) - Previous versions, can switch or delete

**When you update data:**
- Changes only affect the ACTIVE rule set
- Inactive versions stay unchanged
- You can switch back anytime by clicking "Activate"

---

## Quick Reference

| Action | Steps |
|--------|-------|
| **Add display score** | Click "Add Manual Score" → Fill form → Click Add |
| **View all scores** | Scroll down to "Scoring Values" section |
| **Edit score** | Click on score number in "Scoring Values" → Type new value |
| **Delete score** | Click red trash icon next to score |
| **Save changes** | Click "Save Rules" (green button at top) |
| **Switch rule set** | Click "Activate" on any inactive version |
| **See status** | Check right sidebar for ACTIVE/INACTIVE badges |

---

## Common Mistakes to Avoid

❌ **Mistake:** Adding score but not clicking "Save Rules"  
✅ **Fix:** Always click green "Save Rules" button after adding

❌ **Mistake:** Adding to inactive rule set  
✅ **Fix:** Make sure it's the ACTIVE one (green panel at top left)

❌ **Mistake:** Special characters in display name  
✅ **Fix:** Keep it simple: "AMOLED 3000 nits 144Hz" works fine

❌ **Mistake:** Forgetting to update all specs  
✅ **Fix:** Add scores for: chipset, cpu, display, ram, storage, battery, camera, os, etc.

---

## If Something Goes Wrong

**Lost changes?**
- Click "Refresh" button (circular arrow) to reload

**Want to revert?**
- Switch to previous version in sidebar (click "Activate")

**Scores disappeared?**
- Check if rule set is ACTIVE (green badge)
- If INACTIVE, that version is separate

---

## Next Steps

After adding all display scores:

1. Add scores for other specs (CPU, RAM, etc.)
2. Test with actual device data
3. Adjust scores based on real performance
4. Create new versions for different regions/markets
5. Switch between versions as needed

