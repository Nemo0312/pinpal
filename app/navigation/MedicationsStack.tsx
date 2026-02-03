import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MedicationsScreen } from '../screens/MedicationsScreen';
import { MedicationDetailScreen } from '../screens/MedicationDetailScreen';
import { AddMedicationScreen } from '../screens/AddMedicationScreen';

export type MedicationsStackParamList = {
    MedicationsList: undefined;
    MedicationDetail: { medicationId: string };
    AddMedication: undefined;
    EditMedication: { medicationId: string };
};

const Stack = createNativeStackNavigator<MedicationsStackParamList>();

export function MedicationsStack() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen name="MedicationsList" component={MedicationsScreen} />
            <Stack.Screen name="MedicationDetail" component={MedicationDetailScreen} />
            <Stack.Screen
                name="AddMedication"
                component={AddMedicationScreen}
                options={{ presentation: 'modal' }}
            />
            <Stack.Screen
                name="EditMedication"
                component={AddMedicationScreen}
                options={{ presentation: 'modal' }}
            />
        </Stack.Navigator>
    );
}
