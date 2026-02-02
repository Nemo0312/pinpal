import { NavigationContainer } from '@react-navigation/native';
import { AppNavigator } from './AppNavigator';

export function RootStack() {
    const linking = {
        prefixes: ['http://localhost:8081', 'pinpal://'],
        config: {
            screens: {
                Home: '',
                Meds: 'meds',
                Labs: 'labs',
                Stats: 'stats',
                More: 'more',
            },
        },
    };

    return (
        <NavigationContainer linking={linking} documentTitle={{ enabled: false }}>
            <AppNavigator />
        </NavigationContainer>
    );
}
