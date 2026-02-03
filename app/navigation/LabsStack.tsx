import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LabResultsScreen } from '../screens/LabResultsScreen';
import { LabResultDetailScreen } from '../screens/LabResultDetailScreen';
import { BiomarkerTrendsScreen } from '../screens/BiomarkerTrendsScreen';

export type LabsStackParamList = {
    LabResultsList: undefined;
    LabResultDetail: { labResultId: string };
    BiomarkerTrends: { biomarkerName: string };
};

const Stack = createNativeStackNavigator<LabsStackParamList>();

export function LabsStack() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen name="LabResultsList" component={LabResultsScreen} />
            <Stack.Screen name="LabResultDetail" component={LabResultDetailScreen} />
            <Stack.Screen name="BiomarkerTrends" component={BiomarkerTrendsScreen} />
        </Stack.Navigator>
    );
}
