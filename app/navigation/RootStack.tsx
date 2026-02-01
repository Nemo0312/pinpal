import { NavigationContainer } from '@react-navigation/native';
import { AppNavigator } from './AppNavigator';

export function RootStack() {
    return (
        <NavigationContainer>
            <AppNavigator />
        </NavigationContainer>
    );
}
