
import { View, Text } from 'react-native';
import { useInjectableStore } from '@src/state/injectableStore';

export function HomeScreen() {
    const injectables = useInjectableStore((state) => state.injectables);

    return (
        <View>
            <Text>PinPal Home</Text>
            {/* List injectables... */}
            {injectables.map((injectable) => (
                <Text key={injectable.id}>{injectable.name}</Text>
            ))}
        </View>
    );
}
