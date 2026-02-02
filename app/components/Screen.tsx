import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, SafeAreaView, ScrollView } from 'react-native';
import { colors, layout } from '@app/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    contentContainerStyle?: StyleProp<ViewStyle>;
    scrollable?: boolean;
}

// app/components/Screen.tsx

export function Screen({ children, style, contentContainerStyle, scrollable = false }: ScreenProps) {
    const insets = useSafeAreaInsets();
    const Container = scrollable ? ScrollView : View;

    return (
        <View style={[styles.safeArea, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <Container
                // Force the container to take up all available vertical space
                style={[{ flex: 1 }, style]}
                contentContainerStyle={[
                    { flexGrow: 1, minHeight: '100%' as any }, // Crucial for Web
                    styles.contentContainer,
                    contentContainerStyle
                ]}
            >
                {children}
            </Container>
        </View>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: colors.background,
    },
    container: {
        flex: 1,
    },
    contentContainer: {
        padding: layout.screenPadding,
        flexGrow: 1,
    },
});
