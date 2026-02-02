import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet } from 'react-native';
import { HomeScreen } from '@app/screens/HomeScreen';

// Placeholder screens until we build them
function MedicationsScreen() {
    return null;
}

function LabsScreen() {
    return null;
}

function StatsScreen() {
    return null;
}

function MoreScreen() {
    return null;
}

export type AppTabParamList = {
    Home: undefined;
    Meds: undefined;
    Labs: undefined;
    Stats: undefined;
    More: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

export function AppNavigator() {
    return (
        <View style={styles.container}>
            <Tab.Navigator
                screenOptions={{
                    headerShown: false,
                    tabBarStyle: {
                        backgroundColor: '#1a1a2e',
                        borderTopColor: '#16213e',
                    },
                    tabBarActiveTintColor: '#e94560',
                    tabBarInactiveTintColor: '#a0a0a0',
                }}
            >
                <Tab.Screen
                    name="Home"
                    component={HomeScreen}
                    options={{
                        tabBarLabel: 'Home',
                    }}
                />
                <Tab.Screen
                    name="Meds"
                    component={MedicationsScreen}
                    options={{
                        tabBarLabel: 'Meds',
                    }}
                />
                <Tab.Screen
                    name="Labs"
                    component={LabsScreen}
                    options={{
                        tabBarLabel: 'Labs',
                    }}
                />
                <Tab.Screen
                    name="Stats"
                    component={StatsScreen}
                    options={{
                        tabBarLabel: 'Stats',
                    }}
                />
                <Tab.Screen
                    name="More"
                    component={MoreScreen}
                    options={{
                        tabBarLabel: 'More',
                    }}
                />
            </Tab.Navigator>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
