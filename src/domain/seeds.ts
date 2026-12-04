// Built-in library entries created with a new vault. Users can add custom ones alongside.
import type { Biomarker, BlockType, DayType, Exercise } from './library';

type Category = BlockType['category'];

const BUILT_IN_BLOCK_TYPES: ReadonlyArray<[name: string, category: Category]> = [
  ['Wake', 'wake'],
  ['Fasted cardio', 'cardio'],
  ['Breakfast', 'meal'],
  ['Meal', 'meal'],
  ['Lunch', 'meal'],
  ['Dinner', 'meal'],
  ['Shake', 'shake'],
  ['Pre-workout', 'shake'],
  ['Post-workout', 'shake'],
  ['Gym', 'gym'],
  ['Injection', 'injection'],
  ['Supplements', 'supplements'],
  ['Bed', 'bed'],
];

const BUILT_IN_DAY_TYPES: ReadonlyArray<[name: string, color: string]> = [
  ['Training day', '#2563eb'],
  ['Rest day', '#16a34a'],
];

export function builtInBlockTypes(now: string, newId: () => string): BlockType[] {
  return BUILT_IN_BLOCK_TYPES.map(([name, category]) => ({
    id: newId(),
    name,
    category,
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }));
}

export function builtInDayTypes(now: string, newId: () => string): DayType[] {
  return BUILT_IN_DAY_TYPES.map(([name, color]) => ({
    id: newId(),
    name,
    color,
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }));
}

type ExerciseSeed = [name: string, muscleGroup: string, equipment: string];

const STRENGTH: readonly ExerciseSeed[] = [
  ['Barbell bench press', 'Chest', 'Barbell'],
  ['Incline barbell press', 'Chest', 'Barbell'],
  ['Dumbbell bench press', 'Chest', 'Dumbbells'],
  ['Incline dumbbell press', 'Chest', 'Dumbbells'],
  ['Cable fly', 'Chest', 'Cable'],
  ['Pec deck', 'Chest', 'Machine'],
  ['Dips', 'Chest', 'Bodyweight'],
  ['Overhead press', 'Shoulders', 'Barbell'],
  ['Dumbbell shoulder press', 'Shoulders', 'Dumbbells'],
  ['Side delt raise', 'Shoulders', 'Dumbbells'],
  ['Cable lateral raise', 'Shoulders', 'Cable'],
  ['Rear delt fly', 'Shoulders', 'Dumbbells'],
  ['Face pull', 'Shoulders', 'Cable'],
  ['Wide-grip pulldown', 'Back', 'Cable'],
  ['Pull-up', 'Back', 'Bodyweight'],
  ['Chin-up', 'Back', 'Bodyweight'],
  ['Straight-arm pullover', 'Back', 'Cable'],
  ['Isolateral lat pulldown', 'Back', 'Machine'],
  ['Seated cable row', 'Back', 'Cable'],
  ['T-bar row', 'Back', 'Machine'],
  ['Barbell row', 'Back', 'Barbell'],
  ['Single-arm dumbbell row', 'Back', 'Dumbbells'],
  ['Deadlift', 'Back', 'Barbell'],
  ['Barbell curl', 'Biceps', 'Barbell'],
  ['EZ-bar curl', 'Biceps', 'EZ bar'],
  ['Incline dumbbell curl', 'Biceps', 'Dumbbells'],
  ['Hammer curl', 'Biceps', 'Dumbbells'],
  ['Cross-body hammer curl', 'Biceps', 'Dumbbells'],
  ['Preacher curl', 'Biceps', 'Machine'],
  ['Tricep pushdown', 'Triceps', 'Cable'],
  ['Rope pushdown', 'Triceps', 'Cable'],
  ['Overhead tricep extension', 'Triceps', 'Cable'],
  ['Skull crusher', 'Triceps', 'EZ bar'],
  ['Close-grip bench press', 'Triceps', 'Barbell'],
  ['Squat', 'Quads', 'Barbell'],
  ['Hack squat', 'Quads', 'Machine'],
  ['Leg press', 'Quads', 'Machine'],
  ['Leg extension', 'Quads', 'Machine'],
  ['Bulgarian split squat', 'Quads', 'Dumbbells'],
  ['Walking lunge', 'Quads', 'Dumbbells'],
  ['Romanian deadlift', 'Hamstrings', 'Barbell'],
  ['Seated leg curl', 'Hamstrings', 'Machine'],
  ['Lying leg curl', 'Hamstrings', 'Machine'],
  ['Good morning', 'Hamstrings', 'Barbell'],
  ['Hip thrust', 'Glutes', 'Barbell'],
  ['Hip abduction', 'Glutes', 'Machine'],
  ['Hip adduction', 'Adductors', 'Machine'],
  ['Standing calf raise', 'Calves', 'Machine'],
  ['Seated calf raise', 'Calves', 'Machine'],
  ['Crunch', 'Abs', 'Bodyweight'],
  ['Cable crunch', 'Abs', 'Cable'],
  ['Hanging leg raise', 'Abs', 'Bodyweight'],
  ['Oblique crunch', 'Abs', 'Bodyweight'],
  ['Plank', 'Abs', 'Bodyweight'],
];

const CARDIO: readonly ExerciseSeed[] = [
  ['Walk', 'Cardio', 'Treadmill'],
  ['Incline walk', 'Cardio', 'Treadmill'],
  ['Run', 'Cardio', 'Treadmill'],
  ['Cycling', 'Cardio', 'Bike'],
  ['Stair climber', 'Cardio', 'Machine'],
  ['Rowing machine', 'Cardio', 'Machine'],
  ['Elliptical', 'Cardio', 'Machine'],
];

export function builtInExercises(now: string, newId: () => string): Exercise[] {
  const make =
    (kind: Exercise['kind']) =>
    ([name, muscleGroup, equipment]: ExerciseSeed): Exercise => ({
      id: newId(),
      name,
      kind,
      muscleGroup,
      equipment,
      isCustom: false,
      createdAt: now,
      updatedAt: now,
    });
  return [...STRENGTH.map(make('strength')), ...CARDIO.map(make('cardio'))];
}

/**
 * Common lab markers with typical US units. No reference ranges: those differ between labs and
 * are copied from each report when results are entered.
 */
const BIOMARKERS: ReadonlyArray<[name: string, unit: string]> = [
  ['Total testosterone', 'ng/dL'],
  ['Free testosterone', 'pg/mL'],
  ['Estradiol (E2)', 'pg/mL'],
  ['SHBG', 'nmol/L'],
  ['LH', 'mIU/mL'],
  ['FSH', 'mIU/mL'],
  ['Prolactin', 'ng/mL'],
  ['IGF-1', 'ng/mL'],
  ['TSH', 'mIU/L'],
  ['Free T4', 'ng/dL'],
  ['Hematocrit', '%'],
  ['Hemoglobin', 'g/dL'],
  ['Red blood cells', 'M/uL'],
  ['Platelets', 'K/uL'],
  ['ALT', 'U/L'],
  ['AST', 'U/L'],
  ['Creatinine', 'mg/dL'],
  ['eGFR', 'mL/min/1.73m2'],
  ['Total cholesterol', 'mg/dL'],
  ['HDL', 'mg/dL'],
  ['LDL', 'mg/dL'],
  ['Triglycerides', 'mg/dL'],
  ['Fasting glucose', 'mg/dL'],
  ['HbA1c', '%'],
  ['PSA', 'ng/mL'],
  ['Vitamin D (25-OH)', 'ng/mL'],
];

export function builtInBiomarkers(now: string, newId: () => string): Biomarker[] {
  return BIOMARKERS.map(([name, unit]) => ({
    id: newId(),
    name,
    unit,
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }));
}
