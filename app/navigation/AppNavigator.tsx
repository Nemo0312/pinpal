import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { HomeScreen } from '@app/screens/HomeScreen';
import { MedicationsStack } from './MedicationsStack';
import { LabsStack } from './LabsStack';
import { StatsScreen } from '@app/screens/StatsScreen';
import { SettingsScreen } from '@app/screens/SettingsScreen';
import { colors, spacing, typography } from '@app/theme';

export type AppTabParamList = {
    Home: undefined;
    Meds: undefined;
    Labs: undefined;
    Stats: undefined;
    More: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

// Simple icon component using emoji
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
    const icons: Record<string, string> = {
        Home: '🏠',
        Meds: '💊',
        Labs: '🧪',
        Stats: '📊',
        More: '⚙️',
    };

    return (
        <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
            <Text style={styles.icon}>{icons[name] || '•'}</Text>
        </View>
    );
}

export function AppNavigator() {
    return (
        <View style={styles.container}>
            <Tab.Navigator
                screenOptions={({ route }) => ({
                    headerShown: false,
                    tabBarStyle: styles.tabBar,
                    tabBarActiveTintColor: colors.primary,
                    tabBarInactiveTintColor: colors.textSecondary,
                    tabBarLabelStyle: styles.tabLabel,
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name={route.name} focused={focused} />
                    ),
                })}
            >
                <Tab.Screen
                    name="Home"
                    component={HomeScreen}
                    options={{ tabBarLabel: 'Home' }}
                />
                <Tab.Screen
                    name="Meds"
                    component={MedicationsStack}
                    options={{ tabBarLabel: 'Meds' }}
                />
                <Tab.Screen
                    name="Labs"
                    component={LabsStack}
                    options={{ tabBarLabel: 'Labs' }}
                />
                <Tab.Screen
                    name="Stats"
                    component={StatsScreen}
                    options={{ tabBarLabel: 'Stats' }}
                />
                <Tab.Screen
                    name="More"
                    component={SettingsScreen}
                    options={{ tabBarLabel: 'More' }}
                />
            </Tab.Navigator>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    tabBar: {
        backgroundColor: colors.surface,
        borderTopWidth: 0,
        height: Platform.OS === 'ios' ? 88 : 64,
        paddingTop: spacing.xs,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
            },
            web: {
                boxShadow: '0px -2px 8px rgba(0,0,0,0.05)',
            } as any,
        }),
    },
    tabLabel: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.labelSmall,
        fontWeight: typography.weight.medium,
        marginBottom: Platform.OS === 'ios' ? 0 : spacing.xs,
    },
    iconContainer: {
        width: 64,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContainerActive: {
        backgroundColor: colors.primaryContainer,
    },
    icon: {
        fontSize: 20,
    },
});
