# Bulk add & edit: file format

Add or change many foods, meals, exercises, compounds and supplements, and workouts at once. In the app: **More → Bulk add & edit**
(also linked from **Nutrition → Foods**). The same guide is shown there, with the example and
your current library as downloads.

## How it works

1. Download the example, or your current library (all of it, or only the entries you added).
2. Edit it in any text editor. YAML and JSON are both accepted.
3. Paste it or pick the file under **Import it**, press **Check file**, review what will change,
   then **Apply**. Nothing is saved before that.

## Rules

- A file has up to five lists: `foods`, `meals`, `exercises`, `items` (compounds, medications
  and supplements) and `workouts`. Any of them can be left out. Start it with `version: 1`.
- **Names decide what happens.** An entry whose name matches one you already have (ignoring
  capitals and extra spaces) changes that entry; any other name adds a new one.
- **Changing keeps what you leave out.** Only the fields you write change. `per100g`,
  `strength`, a meal's `items` and a workout's `exercises` are replaced as a whole.
- **Meals refer to foods, and workouts to exercises, by name:** ones already in the app, or ones in
  the same file. In a workout, a list of exercise names means the first is planned and the rest
  are accepted alternatives.
- Level estimate settings and dose schedules aren't part of bulk files; set them up on each item.
- Field names are case-sensitive. A misspelt field is reported (for example
  `foods[1].per100g: unknown field protien`), not ignored.
- Entries with a problem are left out and listed; the rest can still be applied.
- Turn off **Change entries that already exist** to only add new entries.
- In YAML, indent with spaces, and quote names that contain a colon:
  `name: "Shake: post-workout"`.
- Nothing is deleted by a bulk file. Archive entries in the app instead.

## foods

| Field             | Type                                   | Required      | What it is                                                                                  |
| ----------------- | -------------------------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `name`            | text                                   | Yes           | Matches an existing food by name (any capitalisation) to edit it; otherwise adds a new one. |
| `per100g.protein` | number (g)                             | For new foods | Protein per 100 g, in the state given by basis.                                             |
| `per100g.carbs`   | number (g)                             | For new foods | Carbohydrate per 100 g.                                                                     |
| `per100g.fat`     | number (g)                             | For new foods | Fat per 100 g.                                                                              |
| `per100g.kcal`    | number                                 | No            | Calories per 100 g. Left out, it is worked out as 4/4/9.                                    |
| `basis`           | raw, cooked, dry, asPackaged or edible | No            | What state the values describe. New foods default to raw.                                   |
| `category`        | text                                   | No            | Grouping in the food list and grocery list, e.g. Proteins.                                  |
| `cookedYield`     | number                                 | No            | Cooked weight divided by raw or dry weight, e.g. 0.75 for chicken.                          |
| `buyExtraFactor`  | number, 1 or more                      | No            | Extra to buy for peel or trimming, e.g. 1.25.                                               |
| `fridgeLifeDays`  | whole number                           | No            | Days a cooked portion keeps in the fridge.                                                  |
| `pantry`          | true or false                          | No            | Kept in stock; shown as "check stock" on the grocery list.                                  |
| `isEstimate`      | true or false                          | No            | Marks the values as estimates.                                                              |
| `notes`           | text                                   | No            | Anything else.                                                                              |

## meals

| Field           | Type   | Required      | What it is                                                                          |
| --------------- | ------ | ------------- | ----------------------------------------------------------------------------------- |
| `name`          | text   | Yes           | Matches an existing meal by name to edit it; otherwise adds a new one.              |
| `items`         | list   | For new meals | The foods in the meal. When given for an existing meal, it replaces the whole list. |
| `items[].food`  | text   | Yes           | A food name: one already in the app, or one in this file’s foods.                   |
| `items[].grams` | number | Yes           | Grams of the food in its basis state (raw, cooked, dry…).                           |
| `notes`         | text   | No            | Anything else, e.g. how to prepare it.                                              |

## exercises

| Field         | Type               | Required | What it is                                                                 |
| ------------- | ------------------ | -------- | -------------------------------------------------------------------------- |
| `name`        | text               | Yes      | Matches an existing exercise by name to edit it; otherwise adds a new one. |
| `kind`        | strength or cardio | No       | New exercises default to strength.                                         |
| `muscleGroup` | text               | No       | e.g. Chest, Back, Legs.                                                    |
| `equipment`   | text               | No       | e.g. Barbell, Cable, Machine.                                              |
| `notes`       | text               | No       | Cues or setup notes.                                                       |

## items (compounds, medications, supplements)

| Field            | Type                                           | Required      | What it is                                                                                           |
| ---------------- | ---------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------- |
| `name`           | text                                           | Yes           | Matches an existing compound, medication or supplement by name to edit it; otherwise adds a new one. |
| `kind`           | compound, medication or supplement             | For new items | Which list it belongs to.                                                                            |
| `route`          | injection, oral, topical or other              | For new items | How it is taken.                                                                                     |
| `strength.value` | number                                         | No            | Amount in one unit, e.g. 200 for 200 mg per mL. Give value, unit and per together.                   |
| `strength.unit`  | text                                           | With strength | e.g. mg, mcg, IU, g.                                                                                 |
| `strength.per`   | mL, capsule, tablet, scoop, serving, drop or g | With strength | What one unit is. Injectables use mL.                                                                |
| `notes`          | text                                           | No            | Anything else.                                                                                       |

## workouts

| Field                  | Type                          | Required         | What it is                                                                                                                                   |
| ---------------------- | ----------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                 | text                          | Yes              | Matches an existing workout by name to edit it; otherwise adds a new one.                                                                    |
| `focus`                | text                          | No               | The day’s emphasis, e.g. chest focus.                                                                                                        |
| `exercises`            | list                          | For new workouts | The exercises in order. When given for an existing workout, it replaces the whole list.                                                      |
| `exercises[].exercise` | text, or a list of text       | Yes              | An exercise name: one in the app, or one in this file’s exercises. A list means the first is planned and the rest are accepted alternatives. |
| `exercises[].sets`     | whole number                  | No               | Target sets.                                                                                                                                 |
| `exercises[].reps`     | number, or a range like "6-8" | No               | Target reps.                                                                                                                                 |
| `exercises[].notes`    | text                          | No               | Cues, tempo, rest.                                                                                                                           |

## Example (YAML)

```yaml
# RowSpam's Planner bulk file. Lines starting with # are comments.
version: 1

foods:
  # A new food: per100g is required.
  - name: Chicken thigh, skinless
    category: Proteins
    basis: raw
    per100g:
      protein: 19.7
      carbs: 0
      fat: 6.3
    cookedYield: 0.72
    fridgeLifeDays: 4

  - name: Basmati rice
    category: Carbs
    basis: dry
    per100g: { protein: 8.1, carbs: 77.5, fat: 0.9, kcal: 350 }
    cookedYield: 2.9
    pantry: true

  # Editing a food you already have: only the fields you list change.
  - name: Rolled oats
    pantry: true

meals:
  - name: Chicken and rice bowl
    items:
      - food: Chicken thigh, skinless
        grams: 200
      - food: Basmati rice
        grams: 75
    notes: Cook the rice with stock.

exercises:
  - name: Landmine press
    kind: strength
    muscleGroup: Shoulders
    equipment: Barbell

items:
  - name: Vitamin D3
    kind: supplement
    route: oral
    strength: { value: 5000, unit: IU, per: capsule }

  - name: Compound A
    kind: compound
    route: injection
    strength: { value: 200, unit: mg, per: mL }
    notes: Stored in the fridge.

workouts:
  - name: Push
    focus: chest focus
    exercises:
      # A list means the first is planned and the rest are alternatives.
      - exercise: [Barbell bench press, Dumbbell bench press]
        sets: 4
        reps: 6-8
      - exercise: Landmine press
        sets: 3
        reps: 10
        notes: Slow on the way down.
```

## The same example in JSON

```json
{
  "version": 1,
  "foods": [
    {
      "name": "Chicken thigh, skinless",
      "category": "Proteins",
      "basis": "raw",
      "per100g": {
        "protein": 19.7,
        "carbs": 0,
        "fat": 6.3
      },
      "cookedYield": 0.72,
      "fridgeLifeDays": 4
    },
    {
      "name": "Basmati rice",
      "category": "Carbs",
      "basis": "dry",
      "per100g": {
        "protein": 8.1,
        "carbs": 77.5,
        "fat": 0.9,
        "kcal": 350
      },
      "cookedYield": 2.9,
      "pantry": true
    },
    {
      "name": "Rolled oats",
      "pantry": true
    }
  ],
  "meals": [
    {
      "name": "Chicken and rice bowl",
      "items": [
        {
          "food": "Chicken thigh, skinless",
          "grams": 200
        },
        {
          "food": "Basmati rice",
          "grams": 75
        }
      ],
      "notes": "Cook the rice with stock."
    }
  ],
  "exercises": [
    {
      "name": "Landmine press",
      "kind": "strength",
      "muscleGroup": "Shoulders",
      "equipment": "Barbell"
    }
  ],
  "items": [
    {
      "name": "Vitamin D3",
      "kind": "supplement",
      "route": "oral",
      "strength": {
        "value": 5000,
        "unit": "IU",
        "per": "capsule"
      }
    },
    {
      "name": "Compound A",
      "kind": "compound",
      "route": "injection",
      "strength": {
        "value": 200,
        "unit": "mg",
        "per": "mL"
      },
      "notes": "Stored in the fridge."
    }
  ],
  "workouts": [
    {
      "name": "Push",
      "focus": "chest focus",
      "exercises": [
        {
          "exercise": ["Barbell bench press", "Dumbbell bench press"],
          "sets": 4,
          "reps": "6-8"
        },
        {
          "exercise": "Landmine press",
          "sets": 3,
          "reps": 10,
          "notes": "Slow on the way down."
        }
      ]
    }
  ]
}
```
