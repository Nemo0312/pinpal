import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { HomeScreen } from '@app/screens/HomeScreen';
import { MedicationsStack } from './MedicationsStack';
import { LabsStack } from './LabsStack';
import { StatsScreen } from '@app/screens/StatsScreen';
import { SettingsScreen } from '@app/screens/SettingsScreen';
import { spacing, typography, useTheme } from '@app/theme';

export type AppTabParamList = {
    Home: undefined;
    Meds: undefined;
    Labs: undefined;
    Stats: undefined;
    More: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

// Simple icon component using emoji
function TabIcon({ name, focused, activeColor }: { name: string; focused: boolean; activeColor: string }) {
    const { colors } = useTheme();
    const icons: Record<string, string> = {
        Home: '🏠',
        Meds: '💊',
        Labs: '🧪',
        Stats: '📊',
        More: '⚙️',
    };

    return (
        <View style={[
            styles.iconContainer, 
            focused && [styles.iconContainerActive, { backgroundColor: colors.primaryContainer }]
        ]}>
            <Text style={styles.icon}>{icons[name] || '•'}</Text>
        </View>
    );
}

export function AppNavigator() {
    const { colors, isDark } = useTheme();

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <Tab.Navigator
                screenOptions={({ route }) => ({
                    headerShown: false,
                    tabBarStyle: [
                        styles.tabBar,
                        { 
                            backgroundColor: colors.tabBar,
                        },
                        isDark && styles.tabBarDark,
                    ],
                    tabBarActiveTintColor: colors.tabActive,
                    tabBarInactiveTintColor: colors.tabInactive,
                    tabBarLabelStyle: styles.tabLabel,
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name={route.name} focused={focused} activeColor={colors.primaryContainer} />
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
    },
    tabBar: {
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
    tabBarDark: {
        ...Platform.select({
            web: {
                boxShadow: '0px -2px 8px rgba(0,0,0,0.2)',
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
        // backgroundColor set dynamically
    },
    icon: {
        fontSize: 20,
    },
});
