// Screens load on demand so the lock screen stays light.
import { createBrowserRouter, Navigate } from 'react-router';
import { AppShell } from './AppShell';

type Route = Parameters<typeof createBrowserRouter>[0][number];

function comingSoon(path: string, title: string, phase: number, summary: string): Route {
  return {
    path,
    lazy: async () => {
      const { ComingSoon } = await import('@/features/placeholder/ComingSoon');
      return { element: <ComingSoon title={title} phase={phase} summary={summary} /> };
    },
  };
}

export function createAppRouter(): ReturnType<typeof createBrowserRouter> {
  return createBrowserRouter([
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
            Component: (await import('@/features/training/ExerciseScreens')).ExerciseLibraryScreen,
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
        comingSoon(
          'nutrition',
          'Nutrition',
          5,
          'Foods, meals, macro targets and the substitution calculator.',
        ),
        {
          path: 'progress',
          lazy: async () => ({
            Component: (await import('@/features/progress/ProgressScreen')).ProgressScreen,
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
  ]);
}
