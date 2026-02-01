# Healthcare App UI Workflow Architecture

## Executive Summary

This document provides a complete UI/UX workflow design for a healthcare tracking application that manages medications, lab results, biomarkers, notifications, and settings. It covers screen layouts, user interactions, data flows, state management, and error handling patterns.

---

## Table of Contents

1. [App Structure Overview](#1-app-structure-overview)
2. [Dashboard (Home Screen)](#2-dashboard-home-screen)
3. [Medications Module](#3-medications-module)
4. [Lab Results Module](#4-lab-results-module)
5. [Notifications Module](#5-notifications-module)
6. [Settings Module](#6-settings-module)
7. [State Management](#7-state-management)
8. [Performance & Optimization](#8-performance-optimization)

---

## 1. App Structure Overview

### 1.1 Navigation Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Bottom Tab Navigation               │
├──────────┬──────────┬──────────┬──────────┬─────────┤
│   Home   │   Meds   │  Labs    │  Stats   │  More   │
└──────────┴──────────┴──────────┴──────────┴─────────┘
```

**Primary Screens:**
- **Home**: Dashboard with today's overview and quick actions
- **Meds**: Full medication list with CRUD operations
- **Labs**: Lab results history and biomarker tracking
- **Stats**: Trends, charts, and analytics
- **More**: Settings, profile, notifications, export/import

### 1.2 Information Hierarchy

```
App Launch
  ├── Initialize Settings (loadSettings / initializeSettings)
  ├── Load Dashboard Data
  │   ├── Today's Medications (loadAllMedications + loadSchedules)
  │   ├── Recent Lab Results (loadRecentLabResult + loadBiomarkers)
  │   └── Pending Notifications
  └── Enable Background Services
      └── Notification Scheduler
```

---

## 2. Dashboard (Home Screen)

### 2.1 Purpose
Provide at-a-glance view of critical health tracking information with quick access to common actions.

### 2.2 Screen Layout

```
┌─────────────────────────────────────────────────┐
│ Good morning, Sarah          📅 Sun, Feb 1  ⚙️  │
├─────────────────────────────────────────────────┤
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ 💊 Today's Medications              3/5    │ │
│ ├─────────────────────────────────────────────┤ │
│ │ ✅ Metformin 500mg           8:00 AM       │ │
│ │ ✅ Lisinopril 10mg           8:00 AM       │ │
│ │ ⏰ Vitamin D 2000IU          2:00 PM  [✓] │ │
│ │ ⏰ Metformin 500mg           8:00 PM  [✓] │ │
│ │ ⏰ Atorvastatin 20mg         9:00 PM  [✓] │ │
│ │                                             │ │
│ │           [View All Medications]            │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ 🔬 Latest Lab Results      Jan 15, 2026    │ │
│ ├─────────────────────────────────────────────┤ │
│ │ Lipid Panel                                 │ │
│ │ • Total Cholesterol    ⚠️  210 mg/dL       │ │
│ │ • LDL Cholesterol      ⚠️  135 mg/dL       │ │
│ │ • HDL Cholesterol      ✅  55 mg/dL        │ │
│ │ • Triglycerides        ✅  100 mg/dL       │ │
│ │                                             │ │
│ │           [View Full Results]               │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ 📊 Quick Stats                              │ │
│ ├─────────────────────────────────────────────┤ │
│ │ Adherence this week:  96% ▲                 │ │
│ │ Next appointment:     Feb 15                │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│                                            [+]   │
└─────────────────────────────────────────────────┘
```

### 2.3 Data Loading Flow

```javascript
async function loadDashboard() {
  setLoading(true);
  
  try {
    // 1. Load user settings (affects display)
    const settings = await loadSettings();
    applySettings(settings);
    
    // 2. Load today's medication schedule
    const medications = await loadAllMedications();
    const activeMeds = medications.filter(m => 
      !m.endDate || new Date(m.endDate) >= new Date()
    );
    
    // 3. Get all schedules for active medications
    const schedulesData = await Promise.all(
      activeMeds.map(med => loadSchedules(med.id))
    );
    const allSchedules = schedulesData.flat();
    
    // 4. Filter to today's schedules
    const today = new Date().toDateString();
    const todaySchedules = allSchedules.filter(schedule => {
      if (schedule.status !== 'active') return false;
      return shouldScheduleOccurToday(schedule, today);
    });
    
    // 5. Load dose history for today
    const doseHistoryData = await Promise.all(
      todaySchedules.map(schedule => 
        loadDoseHistory(schedule.id, { date: today })
      )
    );
    
    // 6. Merge schedules with recorded doses
    const medicationStatus = todaySchedules.map(schedule => {
      const dose = doseHistoryData
        .flat()
        .find(d => d.scheduleId === schedule.id);
      
      const medication = activeMeds.find(m => m.id === schedule.medicationId);
      
      return {
        scheduleId: schedule.id,
        medicationId: medication.id,
        name: medication.name,
        dosage: medication.dosage,
        scheduledTime: schedule.time,
        status: dose ? dose.status : 'pending',
        takenAt: dose?.actualTime
      };
    });
    
    // Sort by time
    medicationStatus.sort((a, b) => 
      parseTime(a.scheduledTime) - parseTime(b.scheduledTime)
    );
    
    // 7. Load most recent lab result
    const recentLab = await loadRecentLabResult();
    let labData = null;
    
    if (recentLab) {
      const biomarkers = await loadBiomarkers(recentLab.id);
      const abnormal = biomarkers.filter(b => isOutOfRange(b));
      
      labData = {
        ...recentLab,
        biomarkers,
        abnormalCount: abnormal.length
      };
    }
    
    // 8. Update state
    setState({
      todayMedications: medicationStatus,
      labResult: labData,
      loading: false
    });
    
  } catch (error) {
    console.error('Dashboard load error:', error);
    showError('Failed to load dashboard data');
    setLoading(false);
  }
}
```

### 2.4 Quick Dose Recording

**User Action**: Tap checkmark button next to pending medication

```javascript
async function handleQuickDose(medicationStatus) {
  const { scheduleId, name, dosage, scheduledTime } = medicationStatus;
  
  // 1. Show confirmation dialog
  const now = new Date();
  const timeStr = formatTime(now);
  
  const confirmed = await showDialog({
    title: 'Record Dose',
    message: `${name} ${dosage}\nTaken at ${timeStr}?`,
    buttons: [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: 'default' }
    ]
  });
  
  if (!confirmed) return;
  
  // 2. Optimistic UI update
  updateMedicationUIStatus(scheduleId, 'taken', now);
  
  try {
    // 3. Record dose in database
    await recordDose(scheduleId, now, 'taken');
    
    // 4. Find and acknowledge related notification
    const notifications = await getActiveNotifications();
    const relatedNotification = notifications.find(
      n => n.scheduleId === scheduleId && isSameDay(n.time, now)
    );
    
    if (relatedNotification) {
      await markAcknowledged(relatedNotification.id, now);
    }
    
    // 5. Show success feedback
    showToast(`${name} recorded ✓`);
    
    // 6. Haptic feedback
    triggerHaptic('success');
    
  } catch (error) {
    // 7. Revert optimistic update
    revertMedicationUIStatus(scheduleId);
    showError('Failed to record dose. Please try again.');
    console.error(error);
  }
}
```

### 2.5 Floating Action Button

```javascript
const quickActions = [
  {
    icon: '💊',
    label: 'Record Dose',
    onPress: () => navigateTo('QuickDoseEntry')
  },
  {
    icon: '🔬',
    label: 'Upload Lab Result',
    onPress: () => navigateTo('UploadLabResult')
  },
  {
    icon: '➕',
    label: 'Add Medication',
    onPress: () => navigateTo('AddMedication')
  },
  {
    icon: '🔔',
    label: 'View Notifications',
    onPress: () => navigateTo('Notifications')
  }
];
```

---

## 3. Medications Module

### 3.1 Medications List Screen

#### Layout

```
┌─────────────────────────────────────────────────┐
│ [← Back]  Medications                       [+] │
├─────────────────────────────────────────────────┤
│ 🔍 Search medications...                  [≡]   │
├─────────────────────────────────────────────────┤
│                                                  │
│ ACTIVE (5)                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ 💊 Metformin 500mg                     [>] │ │
│ │ Prescription • Twice daily                  │ │
│ │ Next: Today at 8:00 PM                      │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ 💊 Lisinopril 10mg                     [>] │ │
│ │ Prescription • Once daily (morning)         │ │
│ │ Next: Tomorrow at 8:00 AM                   │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ 💊 Vitamin D 2000IU                    [>] │ │
│ │ Supplement • Once daily (afternoon)         │ │
│ │ Next: Today at 2:00 PM                      │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ PAUSED (1)                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ 💊 Ibuprofen 200mg                     [>] │ │
│ │ OTC • As needed                             │ │
│ │ Paused                                      │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
└─────────────────────────────────────────────────┘
```

#### Swipe Gestures

```
Swipe Right → Quick dose recording
Swipe Left  → Actions menu (Edit | Pause | Delete)
```

#### Data Loading

```javascript
async function loadMedicationsScreen(filterOptions = {}) {
  setLoading(true);
  
  try {
    // 1. Load all medications
    const medications = await loadAllMedications();
    
    // 2. Apply filters
    let filtered = medications;
    
    if (filterOptions.status === 'active') {
      filtered = medications.filter(m => 
        !m.endDate || new Date(m.endDate) >= new Date()
      );
    } else if (filterOptions.status === 'paused') {
      // Medications with all schedules paused
      filtered = await Promise.all(
        medications.map(async (med) => {
          const schedules = await loadSchedules(med.id);
          const allPaused = schedules.every(s => s.status === 'paused');
          return allPaused ? med : null;
        })
      ).then(results => results.filter(Boolean));
    } else if (filterOptions.status === 'ended') {
      filtered = medications.filter(m => 
        m.endDate && new Date(m.endDate) < new Date()
      );
    }
    
    if (filterOptions.category) {
      filtered = filtered.filter(m => m.category === filterOptions.category);
    }
    
    // 3. Enrich with schedule data
    const enriched = await Promise.all(
      filtered.map(async (med) => {
        const schedules = await loadSchedules(med.id);
        const activeSchedules = schedules.filter(s => s.status === 'active');
        
        // Calculate next dose
        const nextDose = calculateNextScheduledDose(activeSchedules);
        
        return {
          ...med,
          schedulesCount: schedules.length,
          activeSchedulesCount: activeSchedules.length,
          nextDose
        };
      })
    );
    
    // 4. Sort by next dose time
    enriched.sort((a, b) => {
      if (!a.nextDose) return 1;
      if (!b.nextDose) return -1;
      return new Date(a.nextDose) - new Date(b.nextDose);
    });
    
    // 5. Group by status
    const grouped = {
      active: enriched.filter(m => m.activeSchedulesCount > 0),
      paused: enriched.filter(m => m.activeSchedulesCount === 0 && !m.endDate),
      ended: enriched.filter(m => m.endDate)
    };
    
    setState({ medications: grouped, loading: false });
    
  } catch (error) {
    console.error('Load medications error:', error);
    showError('Failed to load medications');
    setLoading(false);
  }
}
```

### 3.2 Add Medication Flow

#### Step 1: Basic Information

```
┌─────────────────────────────────────────────────┐
│ [✕] Add Medication                     (Step 1/3)│
├─────────────────────────────────────────────────┤
│                                                  │
│ Medication Name *                                │
│ ┌─────────────────────────────────────────────┐ │
│ │ [Search or enter name...]               🔍 │ │
│ └─────────────────────────────────────────────┘ │
│ Suggestions: Metformin, Lisinopril, Aspirin...  │
│                                                  │
│ Dosage *                                         │
│ ┌──────────────┬──────────────────────────────┐ │
│ │ [  500    ] │ [▼ mg                     ] │ │
│ └──────────────┴──────────────────────────────┘ │
│                                                  │
│ Form                                             │
│ ┌─────────────────────────────────────────────┐ │
│ │ [▼ Tablet                              ]   │ │
│ └─────────────────────────────────────────────┘ │
│ Options: Tablet, Capsule, Liquid, Injection...  │
│                                                  │
│ Category *                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ ○ Prescription  ○ Over-the-Counter          │ │
│ │ ● Supplement    ○ Other                     │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Notes (Optional)                                 │
│ ┌─────────────────────────────────────────────┐ │
│ │ Take with food to reduce stomach upset      │ │
│ │                                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│                           [Next: Add Schedule]   │
└─────────────────────────────────────────────────┘
```

#### Step 2: Schedule Configuration

```
┌─────────────────────────────────────────────────┐
│ [← Back] Add Schedule                  (Step 2/3)│
├─────────────────────────────────────────────────┤
│                                                  │
│ Frequency *                                      │
│ ┌─────────────────────────────────────────────┐ │
│ │ ● Daily           ○ Weekly                  │ │
│ │ ○ Every X hours   ○ As needed               │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Times per day: [▼ 2 ]                           │
│                                                  │
│ Schedule 1                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ Time: 08:00 AM                          [⏰] │ │
│ │ Label: Morning dose                         │ │
│ │ ☑️ Remind me 15 minutes before              │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Schedule 2                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ Time: 08:00 PM                          [⏰] │ │
│ │ Label: Evening dose                         │ │
│ │ ☑️ Remind me 15 minutes before              │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Duration                                         │
│ Start Date: [Feb 1, 2026      ]                 │
│ End Date:   [☐ No end date    ]                 │
│                                                  │
│              [Back]              [Next: Review]  │
└─────────────────────────────────────────────────┘
```

#### Step 3: Review & Confirm

```
┌─────────────────────────────────────────────────┐
│ [← Back] Review Medication             (Step 3/3)│
├─────────────────────────────────────────────────┤
│                                                  │
│ 💊 Vitamin D 2000IU                             │
│                                                  │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ MEDICATION DETAILS                               │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ Form: Softgel                                    │
│ Category: Supplement                             │
│ Notes: Take with largest meal of the day        │
│                                                  │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ SCHEDULE                                         │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ • Daily at 2:00 PM (afternoon dose)             │
│   Reminder 15 minutes before                    │
│                                                  │
│ Start: February 1, 2026                          │
│ End: No end date                                 │
│                                                  │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ UPCOMING DOSES                                   │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ • Today at 2:00 PM                               │
│ • Tomorrow at 2:00 PM                            │
│ • Monday at 2:00 PM                              │
│                                                  │
│              [Back]        [Save Medication]     │
└─────────────────────────────────────────────────┘
```

#### Save Flow Logic

```javascript
async function saveMedication(formData) {
  // 1. Validate
  const validation = validateMedicationForm(formData);
  if (!validation.valid) {
    showValidationErrors(validation.errors);
    return;
  }
  
  setSubmitting(true);
  
  try {
    // 2. Create medication record
    const medication = await createMedication({
      name: formData.name,
      dosage: formData.dosage,
      form: formData.form,
      category: formData.category,
      notes: formData.notes,
      startDate: formData.startDate,
      endDate: formData.endDate || null
    });
    
    // 3. Create each schedule
    const createdSchedules = await Promise.all(
      formData.schedules.map(scheduleData => 
        createSchedule(medication.id, {
          time: scheduleData.time,
          frequency: scheduleData.frequency,
          status: 'active',
          reminderMinutes: scheduleData.reminderMinutes,
          label: scheduleData.label
        })
      )
    );
    
    // 4. Schedule system notifications for each
    for (const schedule of createdSchedules) {
      await scheduleNotification({
        scheduleId: schedule.id,
        medicationName: medication.name,
        dosage: medication.dosage,
        time: schedule.time,
        reminderMinutes: schedule.reminderMinutes,
        startDate: medication.startDate,
        endDate: medication.endDate
      });
    }
    
    // 5. Navigate to detail view
    navigateReplace('MedicationDetail', { 
      medicationId: medication.id,
      showSuccessMessage: true
    });
    
    showToast(`${medication.name} added successfully`);
    
  } catch (error) {
    console.error('Save medication error:', error);
    showError('Failed to save medication. Please try again.');
  } finally {
    setSubmitting(false);
  }
}

function validateMedicationForm(formData) {
  const errors = {};
  
  if (!formData.name?.trim()) {
    errors.name = 'Medication name is required';
  }
  
  if (!formData.dosage || formData.dosage <= 0) {
    errors.dosage = 'Valid dosage is required';
  }
  
  if (!formData.category) {
    errors.category = 'Category is required';
  }
  
  if (!formData.schedules || formData.schedules.length === 0) {
    errors.schedules = 'At least one schedule is required';
  } else {
    formData.schedules.forEach((schedule, idx) => {
      if (!schedule.time) {
        errors[`schedule_${idx}_time`] = 'Time is required';
      }
      if (!schedule.frequency) {
        errors[`schedule_${idx}_frequency`] = 'Frequency is required';
      }
    });
  }
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}
```

### 3.3 Medication Detail Screen

```
┌─────────────────────────────────────────────────┐
│ [← Back]  💊 Metformin 500mg             [⋮]   │
├─────────────────────────────────────────────────┤
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ DETAILS                                     │ │
│ ├─────────────────────────────────────────────┤ │
│ │ Dosage: 500mg                               │ │
│ │ Form: Tablet                                │ │
│ │ Category: Prescription                      │ │
│ │ Started: January 1, 2025                    │ │
│ │ Status: Active                              │ │
│ │                                             │ │
│ │ Notes:                                      │ │
│ │ Take with food to reduce stomach upset      │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ SCHEDULES                           [+ Add] │ │
│ ├─────────────────────────────────────────────┤ │
│ │ ⏰ Morning Dose • 8:00 AM      [ON]        │ │
│ │    Daily • Reminder 15 min before           │ │
│ │                                       [Edit] │ │
│ │ ───────────────────────────────────────────  │ │
│ │ ⏰ Evening Dose • 8:00 PM      [ON]        │ │
│ │    Daily • Reminder 15 min before           │ │
│ │                                       [Edit] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ ADHERENCE HISTORY             [View All]    │ │
│ ├─────────────────────────────────────────────┤ │
│ │ Last 30 days: 94% (56 of 60 doses)          │ │
│ │ ████████████████████████░░░ 94%             │ │
│ │                                             │ │
│ │ Recent Activity:                            │ │
│ │ ✅ Today 8:00 AM        Taken on time      │ │
│ │ ✅ Yesterday 8:00 PM    Taken on time      │ │
│ │ ⚠️  Yesterday 8:00 AM    Taken late (9:15)  │ │
│ │ ✅ Feb 29 8:00 PM       Taken on time      │ │
│ │ ❌ Feb 29 8:00 AM       Missed             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ [Record Dose Now]  [Pause All]  [End Medication]│
└─────────────────────────────────────────────────┘
```

#### Toggle Schedule

```javascript
async function handleScheduleToggle(schedule, newStatus) {
  const oldStatus = schedule.status;
  
  // 1. Optimistic UI update
  updateScheduleInUI(schedule.id, { status: newStatus });
  
  try {
    // 2. Update in database
    await updateSchedule(schedule.id, { 
      status: newStatus 
    });
    
    if (newStatus === 'paused') {
      // 3. Cancel notifications for this schedule
      await deleteForSchedule(schedule.id);
      showToast('Schedule paused. Notifications cancelled.');
      
    } else if (newStatus === 'active') {
      // 4. Recreate notifications
      const medication = await loadMedicationDetails(schedule.medicationId);
      
      await scheduleNotification({
        scheduleId: schedule.id,
        medicationName: medication.name,
        dosage: medication.dosage,
        time: schedule.time,
        reminderMinutes: schedule.reminderMinutes,
        startDate: medication.startDate,
        endDate: medication.endDate
      });
      
      showToast('Schedule resumed. Notifications reactivated.');
    }
    
  } catch (error) {
    // 5. Revert UI on error
    updateScheduleInUI(schedule.id, { status: oldStatus });
    showError('Failed to update schedule');
    console.error(error);
  }
}
```

#### Delete Medication

```javascript
async function handleDeleteMedication(medication) {
  // 1. Show confirmation
  const confirmed = await showDialog({
    title: 'Delete Medication?',
    message: `Are you sure you want to delete ${medication.name}? This will permanently remove:\n\n• All schedules\n• Dose history\n• Notifications\n\nThis action cannot be undone.`,
    buttons: [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive' }
    ]
  });
  
  if (!confirmed) return;
  
  setDeleting(true);
  
  try {
    // 2. Load all schedules
    const schedules = await loadSchedules(medication.id);
    
    // 3. Delete notifications for each schedule
    await Promise.all(
      schedules.map(schedule => deleteForSchedule(schedule.id))
    );
    
    // 4. Delete medication (cascades to schedules and doses)
    await deleteMedication(medication.id);
    
    // 5. Navigate back
    navigateBack();
    
    showToast(`${medication.name} deleted`);
    
  } catch (error) {
    console.error('Delete medication error:', error);
    showError('Failed to delete medication');
  } finally {
    setDeleting(false);
  }
}
```

---

## 4. Lab Results Module

### 4.1 Lab Results List

```
┌─────────────────────────────────────────────────┐
│ [← Back]  Lab Results                       [+] │
├─────────────────────────────────────────────────┤
│ Sort: [▼ Newest First]    Filter: [≡]          │
├─────────────────────────────────────────────────┤
│                                                  │
│ JANUARY 2026                                     │
│ ┌─────────────────────────────────────────────┐ │
│ │ Jan 15                                      │ │
│ │ 🔬 Lipid Panel                         [>] │ │
│ │ 4 biomarkers • 2 abnormal                   │ │
│ │                                             │ │
│ │ 🔬 Metabolic Panel                     [>] │ │
│ │ 12 biomarkers • All normal                  │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ OCTOBER 2025                                     │
│ ┌─────────────────────────────────────────────┐ │
│ │ Oct 12                                      │ │
│ │ 🔬 Lipid Panel                         [>] │ │
│ │ 4 biomarkers • 1 abnormal                   │ │
│ │                                             │ │
│ │ 🔬 Thyroid Panel                       [>] │ │
│ │ 3 biomarkers • All normal                   │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ JULY 2025                                        │
│ ┌─────────────────────────────────────────────┐ │
│ │ Jul 8                                       │ │
│ │ 🔬 Lipid Panel                         [>] │ │
│ │ 4 biomarkers • All normal                   │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
└─────────────────────────────────────────────────┘
```

### 4.2 Lab Result Detail

```
┌─────────────────────────────────────────────────┐
│ [← Back]  🔬 Lipid Panel                  [⋮]  │
│           January 15, 2026                       │
├─────────────────────────────────────────────────┤
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ TEST INFORMATION                            │ │
│ ├─────────────────────────────────────────────┤ │
│ │ Lab: Quest Diagnostics                      │ │
│ │ Test Date: January 15, 2026                 │ │
│ │ Ordered by: Dr. Sarah Smith                 │ │
│ │ Notes: Fasting test - 12 hour fast          │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ RESULTS                     [View Trends]   │ │
│ ├─────────────────────────────────────────────┤ │
│ │ ⚠️  Total Cholesterol                      │ │
│ │     210 mg/dL                               │ │
│ │     Reference: <200 mg/dL                   │ │
│ │     ▲ 15 mg/dL higher than Oct 2025         │ │
│ │ ───────────────────────────────────────────  │ │
│ │ ⚠️  LDL Cholesterol                        │ │
│ │     135 mg/dL                               │ │
│ │     Reference: <100 mg/dL                   │ │
│ │     ▲ 10 mg/dL higher than Oct 2025         │ │
│ │ ───────────────────────────────────────────  │ │
│ │ ✅ HDL Cholesterol                          │ │
│ │     55 mg/dL                                │ │
│ │     Reference: >40 mg/dL                    │ │
│ │     ━ Same as Oct 2025                      │ │
│ │ ───────────────────────────────────────────  │ │
│ │ ✅ Triglycerides                            │ │
│ │     100 mg/dL                               │ │
│ │     Reference: <150 mg/dL                   │ │
│ │     ▼ 5 mg/dL lower than Oct 2025           │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ [Share PDF]     [Edit]     [Delete]             │
└─────────────────────────────────────────────────┘
```

#### Loading Logic

```javascript
async function loadLabResultDetail(labResultId) {
  setLoading(true);
  
  try {
    // 1. Load lab result metadata
    const labResult = await loadLabResult(labResultId);
    
    // 2. Load biomarkers for this result
    const biomarkers = await loadBiomarkers(labResultId);
    
    // 3. Load previous results for comparison
    const allResults = await loadAllLabResults();
    const previousResults = allResults
      .filter(r => 
        r.labType === labResult.labType && 
        r.id !== labResultId &&
        new Date(r.testDate) < new Date(labResult.testDate)
      )
      .sort((a, b) => new Date(b.testDate) - new Date(a.testDate));
    
    const previousResult = previousResults[0];
    
    // 4. Enrich biomarkers with comparison and status
    const enrichedBiomarkers = await Promise.all(
      biomarkers.map(async (biomarker) => {
        // Determine status
        const status = categorizeBiomarker(
          biomarker.value,
          biomarker.referenceRangeLow,
          biomarker.referenceRangeHigh
        );
        
        // Get comparison if previous result exists
        let comparison = null;
        if (previousResult) {
          const previousBiomarkers = await loadBiomarkers(previousResult.id);
          const previousBiomarker = previousBiomarkers.find(
            b => b.name === biomarker.name
          );
          
          if (previousBiomarker) {
            const diff = biomarker.value - previousBiomarker.value;
            comparison = {
              previousValue: previousBiomarker.value,
              difference: diff,
              percentChange: (diff / previousBiomarker.value) * 100,
              previousDate: previousResult.testDate
            };
          }
        }
        
        return {
          ...biomarker,
          status,
          comparison
        };
      })
    );
    
    // 5. Sort: abnormal first, then by name
    enrichedBiomarkers.sort((a, b) => {
      const statusOrder = { abnormal: 0, borderline: 1, normal: 2 };
      const statusDiff = statusOrder[a.status] - statusOrder[b.status];
      if (statusDiff !== 0) return statusDiff;
      return a.name.localeCompare(b.name);
    });
    
    setState({
      labResult,
      biomarkers: enrichedBiomarkers,
      loading: false
    });
    
  } catch (error) {
    console.error('Load lab result error:', error);
    showError('Failed to load lab result');
    setLoading(false);
  }
}

function categorizeBiomarker(value, low, high) {
  // Normal range
  if (value >= low && value <= high) {
    return 'normal';
  }
  
  // Borderline (within 5% margin)
  const marginLow = low * 0.95;
  const marginHigh = high * 1.05;
  
  if ((value >= marginLow && value < low) || 
      (value > high && value <= marginHigh)) {
    return 'borderline';
  }
  
  // Abnormal
  return 'abnormal';
}
```

### 4.3 Biomarker Trends

```
┌─────────────────────────────────────────────────┐
│ [← Back]  Total Cholesterol Trends              │
├─────────────────────────────────────────────────┤
│                                                  │
│ [3 Mo]  [6 Mo]  [●1 Yr]  [All Time]            │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ 250 ┬                                        │ │
│ │     │ Reference Range: <200 mg/dL            │ │
│ │ 220 ┤─────────────────────────────────────   │ │
│ │     │                              ●         │ │
│ │ 200 ┼─────────────────────────●────          │ │
│ │     │                ●                       │ │
│ │ 180 ┼──────────●─────                        │ │
│ │     │                                        │ │
│ │ 160 ┤    ●                                   │ │
│ │     └───┬────┬────┬────┬────┬────┬────      │ │
│ │       Apr  Jun  Aug  Oct  Dec  Feb          │ │
│ │                                              │ │
│ │ Latest: 210 mg/dL (Jan 15)  ⚠️ High        │ │
│ │ Trend: ▲ Increasing +12% vs 6 months ago    │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ HISTORY                                     │ │
│ ├─────────────────────────────────────────────┤ │
│ │ Jan 15, 2026    210 mg/dL    ⚠️ High       │ │
│ │ Oct 12, 2025    195 mg/dL    ⚠️ High       │ │
│ │ Jul 8, 2025     180 mg/dL    ✅ Normal     │ │
│ │ Apr 3, 2025     165 mg/dL    ✅ Normal     │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ [Export Chart]                  [Share]          │
└─────────────────────────────────────────────────┘
```

#### Trend Calculation

```javascript
async function loadBiomarkerTrends(biomarkerName, timeRange = 'year') {
  setLoading(true);
  
  try {
    // 1. Load all lab results
    const allResults = await loadAllLabResults();
    
    // 2. Filter by time range
    const cutoffDate = getDateForRange(timeRange);
    const filtered = allResults.filter(r => 
      new Date(r.testDate) >= cutoffDate
    );
    
    // 3. Extract biomarker from each result
    const dataPoints = [];
    for (const result of filtered) {
      const biomarkers = await loadBiomarkers(result.id);
      const biomarker = biomarkers.find(b => b.name === biomarkerName);
      
      if (biomarker) {
        dataPoints.push({
          date: result.testDate,
          value: biomarker.value,
          unit: biomarker.unit,
          referenceRangeLow: biomarker.referenceRangeLow,
          referenceRangeHigh: biomarker.referenceRangeHigh,
          labResultId: result.id
        });
      }
    }
    
    // 4. Sort chronologically
    const sorted = sortBiomarkersByDate(dataPoints);
    
    // 5. Calculate trend statistics
    if (sorted.length >= 2) {
      const latest = sorted[sorted.length - 1];
      const oldest = sorted[0];
      const sixMonthsAgo = sorted.find(point => {
        const monthsDiff = monthsBetween(
          new Date(point.date), 
          new Date(latest.date)
        );
        return monthsDiff >= 6;
      }) || oldest;
      
      const stats = {
        latest: latest.value,
        latestDate: latest.date,
        latestStatus: categorizeBiomarker(
          latest.value,
          latest.referenceRangeLow,
          latest.referenceRangeHigh
        ),
        average: calculateAverage(sorted.map(p => p.value)),
        changeVs6Months: {
          absolute: latest.value - sixMonthsAgo.value,
          percent: ((latest.value - sixMonthsAgo.value) / sixMonthsAgo.value) * 100,
          direction: latest.value > sixMonthsAgo.value ? 'increasing' : 'decreasing'
        },
        overallTrend: calculateLinearTrend(sorted)
      };
      
      setState({
        dataPoints: sorted,
        stats,
        loading: false
      });
    } else {
      setState({
        dataPoints: sorted,
        stats: null,
        loading: false
      });
    }
    
  } catch (error) {
    console.error('Load trends error:', error);
    showError('Failed to load trends');
    setLoading(false);
  }
}

function calculateLinearTrend(dataPoints) {
  // Simple linear regression
  const n = dataPoints.length;
  if (n < 2) return 'insufficient_data';
  
  const dates = dataPoints.map(p => new Date(p.date).getTime());
  const values = dataPoints.map(p => p.value);
  
  const avgDate = dates.reduce((a, b) => a + b, 0) / n;
  const avgValue = values.reduce((a, b) => a + b, 0) / n;
  
  let numerator = 0;
  let denominator = 0;
  
  for (let i = 0; i < n; i++) {
    numerator += (dates[i] - avgDate) * (values[i] - avgValue);
    denominator += Math.pow(dates[i] - avgDate, 2);
  }
  
  const slope = numerator / denominator;
  
  // Classify trend
  const threshold = 0.0001; // Adjust based on typical biomarker units
  if (Math.abs(slope) < threshold) return 'stable';
  return slope > 0 ? 'increasing' : 'decreasing';
}
```

### 4.4 Upload Lab Result

#### Step 1: Choose Method

```
┌─────────────────────────────────────────────────┐
│ [✕] Upload Lab Results                           │
├─────────────────────────────────────────────────┤
│                                                  │
│ How would you like to add your results?          │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │  📸  Scan Document                          │ │
│ │                                             │ │
│ │  Take a photo or upload a PDF of your       │ │
│ │  lab report                                 │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │  ✍️  Manual Entry                           │ │
│ │                                             │ │
│ │  Type in your results manually              │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │  📱  Import from Health App                 │ │
│ │                                             │ │
│ │  Connect to Apple Health or Google Fit      │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
└─────────────────────────────────────────────────┘
```

#### Step 2: Lab Information (Manual Entry Path)

```
┌─────────────────────────────────────────────────┐
│ [← Back] Lab Information               (Step 1/3)│
├─────────────────────────────────────────────────┤
│                                                  │
│ Lab Type *                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ [▼ Lipid Panel                         ]   │ │
│ └─────────────────────────────────────────────┘ │
│ Common: Lipid Panel, CBC, Metabolic Panel...    │
│                                                  │
│ Test Date *                                      │
│ ┌─────────────────────────────────────────────┐ │
│ │ January 15, 2026                        [📅]│ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Lab Facility                                     │
│ ┌─────────────────────────────────────────────┐ │
│ │ Quest Diagnostics                           │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Ordering Provider                                │
│ ┌─────────────────────────────────────────────┐ │
│ │ Dr. Sarah Smith                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ Notes (Optional)                                 │
│ ┌─────────────────────────────────────────────┐ │
│ │ Fasting test - 12 hour fast                 │ │
│ │                                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│                         [Next: Add Biomarkers]   │
└─────────────────────────────────────────────────┘
```

#### Step 3: Add Biomarkers

```
┌─────────────────────────────────────────────────┐
│ [← Back] Add Biomarkers                (Step 2/3)│
├─────────────────────────────────────────────────┤
│                                                  │
│ Results for: Lipid Panel                         │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ Total Cholesterol                      [✓] │ │
│ │ 210 mg/dL                                   │ │
│ │ Reference: 0 - 200 mg/dL          ⚠️ High  │ │
│ │                                      [Edit] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ LDL Cholesterol                        [✓] │ │
│ │ 135 mg/dL                                   │ │
│ │ Reference: 0 - 100 mg/dL          ⚠️ High  │ │
│ │                                      [Edit] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ HDL Cholesterol                        [✓] │ │
│ │ 55 mg/dL                                    │ │
│ │ Reference: >40 mg/dL             ✅ Normal │ │
│ │                                      [Edit] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│           [+ Add Another Biomarker]              │
│                                                  │
│              [Back]              [Next: Review]  │
└─────────────────────────────────────────────────┘
```

**Add Biomarker Modal:**

```
┌──────────────────────────────────────┐
│ [✕] Add Biomarker                    │
├──────────────────────────────────────┤
│                                      │
│ Biomarker Name *                     │
│ ┌────────────────────────────────┐  │
│ │ [Search...]                🔍 │  │
│ └────────────────────────────────┘  │
│ Suggestions:                         │
│ • Triglycerides                      │
│ • Glucose                            │
│ • Hemoglobin A1c                     │
│                                      │
│ Value *         Unit *               │
│ ┌──────────┬─────────────────────┐  │
│ │ [ 100 ] │ [▼ mg/dL       ]   │  │
│ └──────────┴─────────────────────┘  │
│                                      │
│ Reference Range                      │
│ ┌──────┬────┬──────┐                │
│ │ [ 0 ]  to  [150] │                │
│ └──────┴────┴──────┘                │
│                                      │
│        [Cancel]     [Add]            │
└──────────────────────────────────────┘
```

#### Save Logic

```javascript
async function saveLabResult(formData) {
  // Validate
  if (!formData.labType || !formData.testDate) {
    showError('Please fill in all required fields');
    return;
  }
  
  if (!formData.biomarkers || formData.biomarkers.length === 0) {
    showError('Please add at least one biomarker result');
    return;
  }
  
  setSaving(true);
  
  try {
    // 1. Create lab result
    const labResult = await createLabResult({
      labType: formData.labType,
      testDate: formData.testDate,
      facility: formData.facility,
      orderingProvider: formData.orderingProvider,
      notes: formData.notes
    });
    
    // 2. Create all biomarkers
    await Promise.all(
      formData.biomarkers.map(biomarker =>
        createBiomarker(labResult.id, {
          name: biomarker.name,
          value: biomarker.value,
          unit: biomarker.unit,
          referenceRangeLow: biomarker.refLow,
          referenceRangeHigh: biomarker.refHigh
        })
      )
    );
    
    // 3. Analyze results
    const abnormal = formData.biomarkers.filter(b => 
      b.value < b.refLow || b.value > b.refHigh
    );
    
    // 4. Navigate to detail
    navigateReplace('LabResultDetail', { 
      labResultId: labResult.id 
    });
    
    // 5. Show summary
    if (abnormal.length > 0) {
      showWarning(
        `Lab result saved. ${abnormal.length} biomarker(s) outside normal range.`
      );
    } else {
      showSuccess('Lab result saved. All biomarkers within normal range.');
    }
    
  } catch (error) {
    console.error('Save lab result error:', error);
    showError('Failed to save lab result');
  } finally {
    setSaving(false);
  }
}
```

---

## 5. Notifications Module

### 5.1 Notification Center

```
┌─────────────────────────────────────────────────┐
│ [← Back]  Notifications                          │
├─────────────────────────────────────────────────┤
│ [  Pending  ]  [  History  ]  [  Missed  ]      │
├─────────────────────────────────────────────────┤
│                                                  │
│ TODAY                                            │
│ ┌─────────────────────────────────────────────┐ │
│ │ ⏰ 2:00 PM                                  │ │
│ │ 💊 Vitamin D 2000IU                        │ │
│ │ Scheduled • Reminder at 1:45 PM             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ ⏰ 8:00 PM                                  │ │
│ │ 💊 Metformin 500mg                         │ │
│ │ Scheduled • Reminder at 7:45 PM             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ TOMORROW                                         │
│ ┌─────────────────────────────────────────────┐ │
│ │ ⏰ 8:00 AM                                  │ │
│ │ 💊 Metformin 500mg                         │ │
│ │ Scheduled • Reminder at 7:45 AM             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │ ⏰ 8:00 AM                                  │ │
│ │ 💊 Lisinopril 10mg                         │ │
│ │ Scheduled • Reminder at 7:45 AM             │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
└─────────────────────────────────────────────────┘
```

### 5.2 Notification Lifecycle Management

```javascript
// When a notification is scheduled
async function scheduleNotificationForDose(schedule, medication) {
  const doseTime = parseDateTimeFromSchedule(schedule);
  const reminderTime = new Date(
    doseTime.getTime() - (schedule.reminderMinutes * 60 * 1000)
  );
  
  // 1. Create record in database
  const notification = await scheduleNotification({
    scheduleId: schedule.id,
    medicationName: medication.name,
    dosage: medication.dosage,
    doseTime: doseTime,
    reminderTime: reminderTime,
    status: 'pending'
  });
  
  // 2. Schedule with OS
  await scheduleSystemNotification({
    id: notification.id,
    title: 'Medication Reminder',
    body: `Time to take ${medication.name} ${medication.dosage}`,
    time: reminderTime,
    data: {
      type: 'medication_reminder',
      scheduleId: schedule.id,
      notificationId: notification.id
    }
  });
  
  return notification;
}

// When notification is delivered by OS
async function handleNotificationDelivered(notificationId) {
  await markDelivered(notificationId, new Date());
}

// When user taps notification
async function handleNotificationTapped(notificationId, scheduleId) {
  // 1. Mark as acknowledged
  await markAcknowledged(notificationId, new Date());
  
  // 2. Navigate to medication detail
  const schedule = await loadScheduleDetails(scheduleId);
  navigateTo('MedicationDetail', { 
    medicationId: schedule.medicationId,
    highlightScheduleId: scheduleId
  });
  
  // 3. Optionally show quick dose dialog
  showQuickDoseDialog(schedule);
}

// When notification is dismissed
async function handleNotificationDismissed(notificationId) {
  // Wait some time, then mark as missed
  setTimeout(async () => {
    const notification = await getNotificationById(notificationId);
    if (notification.status === 'delivered') {
      await markMissed(notificationId);
    }
  }, 30 * 60 * 1000); // 30 minutes
}

// When schedule is deleted
async function cleanupNotificationsForSchedule(scheduleId) {
  // Cancel all pending OS notifications
  const notifications = await getPendingNotifications(scheduleId);
  for (const notification of notifications) {
    await cancelSystemNotification(notification.id);
  }
  
  // Delete all records from database
  await deleteForSchedule(scheduleId);
}
```

---

## 6. Settings Module

### 6.1 Settings Screen

```
┌─────────────────────────────────────────────────┐
│ [← Back]  Settings                               │
├─────────────────────────────────────────────────┤
│                                                  │
│ 🎨 APPEARANCE                                   │
│ ┌─────────────────────────────────────────────┐ │
│ │ Theme                                       │ │
│ │ Light                                  [>] │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ Text Size                                   │ │
│ │ Medium                                 [>] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ 🔔 NOTIFICATIONS                                │
│ ┌─────────────────────────────────────────────┐ │
│ │ Enable Notifications               [ON]    │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ Notification Preferences                [>] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ 🔒 PRIVACY & SECURITY                           │
│ ┌─────────────────────────────────────────────┐ │
│ │ Biometric Lock                     [OFF]   │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ Auto-Lock Timeout                           │ │
│ │ 5 minutes                              [>] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ 💾 DATA MANAGEMENT                              │
│ ┌─────────────────────────────────────────────┐ │
│ │ Export All Data                        [>] │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ Import Data                            [>] │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ Clear Cache                            [>] │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ Delete All Data                        [>] │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ℹ️ ABOUT                                        │
│ ┌─────────────────────────────────────────────┐ │
│ │ App Version                                 │ │
│ │ 1.2.0                                       │ │
│ └─────────────────────────────────────────────┘ │
│                                                  │
└─────────────────────────────────────────────────┘
```

### 6.2 Settings Management

```javascript
// Initialize on first launch
async function initializeAppSettings() {
  let settings = await loadSettings();
  
  if (!settings) {
    // Create default settings
    settings = await initializeSettings({
      // Appearance
      theme: 'auto',
      textSize: 'medium',
      
      // Notifications
      notificationsEnabled: true,
      defaultReminderMinutes: 15,
      notificationSound: 'default',
      vibration: true,
      persistentReminders: true,
      persistentReminderInterval: 10,
      quietHoursEnabled: false,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      
      // Privacy
      biometricLock: false,
      autoLockMinutes: 5,
      
      // Data
      cacheEnabled: true,
      analyticsEnabled: false
    });
  }
  
  // Apply settings
  applyTheme(settings.theme);
  setTextSize(settings.textSize);
  
  return settings;
}

// Update a setting
async function handleSettingChange(key, value) {
  const oldValue = getSettingValue(key);
  
  // Optimistic UI update
  updateSettingInUI(key, value);
  
  try {
    // Save to database
    await updateSettings({ [key]: value });
    
    // Handle side effects
    if (key === 'theme') {
      applyTheme(value);
      
    } else if (key === 'textSize') {
      setTextSize(value);
      
    } else if (key === 'notificationsEnabled') {
      if (value === false) {
        // Cancel all scheduled notifications
        await cancelAllScheduledNotifications();
        showToast('Notifications disabled');
      } else {
        // Re-enable notifications
        const hasPermission = await requestNotificationPermission();
        if (hasPermission) {
          await rescheduleAllNotifications();
          showToast('Notifications enabled');
        } else {
          // Revert if permission denied
          updateSettingInUI(key, false);
          await updateSettings({ [key]: false });
          showError('Notification permission denied');
        }
      }
      
    } else if (key === 'biometricLock') {
      if (value === true) {
        const enrolled = await enrollBiometric();
        if (!enrolled) {
          updateSettingInUI(key, false);
          await updateSettings({ [key]: false });
          showError('Biometric enrollment failed');
        } else {
          showToast('Biometric lock enabled');
        }
      } else {
        showToast('Biometric lock disabled');
      }
    }
    
  } catch (error) {
    // Revert on error
    updateSettingInUI(key, oldValue);
    showError('Failed to update setting');
    console.error(error);
  }
}
```

### 6.3 Data Export

```javascript
async function exportAllData() {
  try {
    showLoading('Preparing export...');
    
    // Gather all data
    const medications = await loadAllMedications();
    
    const schedules = [];
    const doses = [];
    for (const med of medications) {
      const medSchedules = await loadSchedules(med.id);
      schedules.push(...medSchedules);
      
      for (const schedule of medSchedules) {
        const scheduleDoses = await loadDoseHistory(schedule.id);
        doses.push(...scheduleDoses);
      }
    }
    
    const labResults = await loadAllLabResults();
    const biomarkers = [];
    for (const result of labResults) {
      const resultBiomarkers = await loadBiomarkers(result.id);
      biomarkers.push(...resultBiomarkers);
    }
    
    // Structure export
    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      appVersion: '1.2.0',
      data: {
        medications,
        schedules,
        doses,
        labResults,
        biomarkers
      }
    };
    
    // Generate file
    const json = JSON.stringify(exportData, null, 2);
    const filename = `health_data_${formatDate(new Date(), 'YYYY-MM-DD')}.json`;
    
    // Share/download
    await shareFile({
      filename,
      content: json,
      mimeType: 'application/json'
    });
    
    showSuccess('Data exported successfully');
    
  } catch (error) {
    showError('Failed to export data');
    console.error(error);
  } finally {
    hideLoading();
  }
}
```

---

## 7. State Management

### 7.1 Global State Structure

```javascript
const AppState = {
  // User & Settings
  user: {
    id: string,
    name: string,
    email: string,
  },
  
  settings: {
    theme: 'light' | 'dark' | 'auto',
    textSize: 'small' | 'medium' | 'large',
    notificationsEnabled: boolean,
    biometricLock: boolean,
    // ... all other settings
  },
  
  // Medications
  medications: {
    list: Medication[],
    loading: boolean,
    error: string | null,
  },
  
  // Lab Results
  labResults: {
    list: LabResult[],
    biomarkerCache: Map<labResultId, Biomarker[]>,
    loading: boolean,
    error: string | null,
  },
  
  // Notifications
  notifications: {
    pending: Notification[],
    history: Notification[],
    missed: Notification[],
    unreadCount: number,
  },
  
  // UI State
  ui: {
    activeScreen: string,
    modalStack: Modal[],
    toastQueue: Toast[],
    loading: boolean,
  },
};
```

### 7.2 Caching Strategy

```javascript
const Cache = {
  medications: {
    data: null,
    timestamp: null,
    ttl: 5 * 60 * 1000 // 5 minutes
  },
  
  settings: {
    data: null,
    timestamp: null,
    ttl: 60 * 60 * 1000 // 1 hour
  }
};

async function getCachedData(key) {
  const cache = Cache[key];
  if (!cache) return null;
  
  const now = Date.now();
  if (cache.data && cache.timestamp && (now - cache.timestamp < cache.ttl)) {
    return cache.data;
  }
  
  return null;
}

function setCachedData(key, data) {
  if (Cache[key]) {
    Cache[key] = {
      ...Cache[key],
      data,
      timestamp: Date.now()
    };
  }
}

function invalidateCache(key) {
  if (Cache[key]) {
    Cache[key].data = null;
    Cache[key].timestamp = null;
  }
}
```

---

## 8. Performance & Optimization

### 8.1 Lazy Loading

```javascript
// Pagination for dose history
async function loadDoseHistoryPaginated(scheduleId, page = 1, pageSize = 20) {
  const offset = (page - 1) * pageSize;
  
  const doses = await loadDoseHistory(scheduleId, {
    limit: pageSize,
    offset
  });
  
  return {
    doses,
    hasMore: doses.length === pageSize,
    nextPage: page + 1
  };
}
```

### 8.2 Debounced Search

```javascript
const debouncedSearch = debounce(async (query) => {
  if (query.length < 2) return;
  
  setSearching(true);
  const results = await searchDatabase(query);
  setSearchResults(results);
  setSearching(false);
}, 300);
```

---

This comprehensive workflow provides a complete blueprint for implementing all features of the healthcare tracking app with proper state management, error handling, and user experience best practices.
