// Screens load on demand so the lock screen stays light.
import { createBrowserRouter, Navigate } from 'react-router';
import { AppShell } from './AppShell';

export function createAppRouter(): ReturnType<typeof createBrowserRouter> {
  return createBrowserRouter(
    [
      {
        element: <AppShell />,
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/features/today/TodayScreen')).TodayScreen,
            }),
          },
          {
            path: 'dashboard',
            lazy: async () => ({
              Component: (await import('@/features/dashboard/DashboardScreen')).DashboardScreen,
            }),
          },
          {
            path: 'protocol',
            lazy: async () => ({
              Component: (await import('@/features/protocol/ProtocolScreen')).ProtocolScreen,
            }),
          },
          {
            path: 'protocol/:itemId',
            lazy: async () => ({
              Component: (await import('@/features/protocol/ItemScreen')).ItemScreen,
            }),
          },
          {
            path: 'training',
            lazy: async () => ({
              Component: (await import('@/features/training/TrainingScreen')).TrainingScreen,
            }),
          },
          {
            path: 'training/exercises',
            lazy: async () => ({
              Component: (await import('@/features/training/ExerciseScreens'))
                .ExerciseLibraryScreen,
            }),
          },
          {
            path: 'training/exercises/:exerciseId',
            lazy: async () => ({
              Component: (await import('@/features/training/ExerciseScreens')).ExerciseScreen,
            }),
          },
          {
            path: 'training/log/:date',
            lazy: async () => ({
              Component: (await import('@/features/training/WorkoutLogScreen')).WorkoutLogScreen,
            }),
          },
          {
            path: 'nutrition',
            lazy: async () => ({
              Component: (await import('@/features/nutrition/NutritionScreen')).NutritionScreen,
            }),
          },
          {
            path: 'nutrition/groceries',
            lazy: async () => ({
              Component: (await import('@/features/nutrition/GroceriesScreen')).GroceriesScreen,
            }),
          },
          {
            path: 'nutrition/foods',
            lazy: async () => ({
              Component: (await import('@/features/nutrition/FoodsScreen')).FoodsScreen,
            }),
          },
          {
            path: 'progress',
            lazy: async () => ({
              Component: (await import('@/features/progress/ProgressScreen')).ProgressScreen,
            }),
          },
          {
            path: 'progress/biomarkers/:biomarkerId',
            lazy: async () => ({
              Component: (await import('@/features/labs/BiomarkerScreen')).BiomarkerScreen,
            }),
          },
          {
            path: 'week',
            lazy: async () => ({
              Component: (await import('@/features/week/WeekScreen')).WeekScreen,
            }),
          },
          {
            path: 'more',
            lazy: async () => ({
              Component: (await import('@/features/more/MoreScreen')).MoreScreen,
            }),
          },
          {
            path: 'more/plans',
            lazy: async () => ({
              Component: (await import('@/features/plans/PlanBlocksScreen')).PlanBlocksScreen,
            }),
          },
          {
            path: 'more/schedule',
            lazy: async () => ({
              Component: (await import('@/features/schedule/ScheduleScreen')).ScheduleScreen,
            }),
          },
          {
            path: 'more/tracking-fields',
            lazy: async () => ({
              Component: (await import('@/features/tracking/TrackingFieldsScreen'))
                .TrackingFieldsScreen,
            }),
          },
          {
            path: 'more/bulk',
            lazy: async () => ({
              Component: (await import('@/features/bulk/BulkScreen')).BulkScreen,
            }),
          },
          {
            path: 'more/import',
            lazy: async () => ({
              Component: (await import('@/features/import/ImportScreen')).ImportScreen,
            }),
          },
          {
            path: 'more/reviews',
            lazy: async () => ({
              Component: (await import('@/features/coach/CoachReviewsScreen')).CoachReviewsScreen,
            }),
          },
          {
            path: 'more/reviews/:reviewId',
            lazy: async () => ({
              Component: (await import('@/features/coach/CoachReviewScreen')).CoachReviewScreen,
            }),
          },
          {
            path: 'more/backup',
            lazy: async () => ({
              Component: (await import('@/features/backup/BackupScreen')).BackupScreen,
            }),
          },
          {
            path: 'more/settings',
            lazy: async () => ({
              Component: (await import('@/features/settings/SettingsScreen')).SettingsScreen,
            }),
          },
          {
            path: 'more/about',
            lazy: async () => ({
              Component: (await import('@/features/about/AboutScreen')).AboutScreen,
            }),
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
    // "/" normally; a sub-path when built with BASE_PATH.
    { basename: import.meta.env.BASE_URL },
  );
}
