/**
 * Material Design 3 Screen wrapper
 * Provides consistent layout, safe area handling, and optional scrolling
 */
import { View, ScrollView, StyleSheet, StyleProp, ViewStyle, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@app/theme';

interface ScreenProps {
    children: React.ReactNode;
    scrollable?: boolean;
    style?: StyleProp<ViewStyle>;
    contentContainerStyle?: StyleProp<ViewStyle>;
    padded?: boolean;
}

export function Screen({
    children,
    scrollable = false,
    style,
    contentContainerStyle,
    padded = true,
}: ScreenProps) {
    const insets = useSafeAreaInsets();

    const containerStyle: ViewStyle = {
        paddingTop: Platform.OS === 'ios' ? insets.top : StatusBar.currentHeight || spacing.lg,
    };

    const content = (
        <View style={[
            styles.inner,
            padded && styles.padded,
            contentContainerStyle,
        ]}>
            {children}
        </View>
    );

    if (scrollable) {
        return (
            <View style={[styles.container, containerStyle, style]}>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {content}
                </ScrollView>
            </View>
        );
    }

    return (
        <View style={[styles.container, containerStyle, style]}>
            {content}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
    inner: {
        flex: 1,
    },
    padded: {
        paddingHorizontal: spacing.lg,
    },
});
