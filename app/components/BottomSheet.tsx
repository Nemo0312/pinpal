/**
 * Material Design 3 Bottom Sheet
 * Modal sheet with slide-up animation and swipe-to-dismiss
 */
import { useEffect, useRef, useCallback } from 'react';
import {
    View,
    StyleSheet,
    Modal,
    TouchableWithoutFeedback,
    Animated,
    PanResponder,
    Dimensions,
    Platform,
} from 'react-native';
import { colors, spacing, layout } from '@app/theme';
import { springPresets } from '../utils/animations';
import { useReducedMotion, useHaptics } from '../hooks';

interface BottomSheetProps {
    /** Whether the sheet is visible */
    visible: boolean;
    /** Callback when the sheet should close */
    onClose: () => void;
    /** Content to display */
    children: React.ReactNode;
    /** Height of the sheet (number for pixels, string for percentage) */
    height?: number | string;
    /** Whether to show the drag handle */
    showHandle?: boolean;
    /** Whether tapping the backdrop closes the sheet */
    closeOnBackdropPress?: boolean;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;

export function BottomSheet({
    visible,
    onClose,
    children,
    height = '50%',
    showHandle = true,
    closeOnBackdropPress = true,
}: BottomSheetProps) {
    const reduceMotion = useReducedMotion();
    const haptics = useHaptics();
    const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;

    // Calculate sheet height in pixels
    const sheetHeight = typeof height === 'string'
        ? (parseFloat(height) / 100) * SCREEN_HEIGHT
        : height;

    const openSheet = useCallback(() => {
        if (reduceMotion) {
            translateY.setValue(0);
            backdropOpacity.setValue(1);
            return;
        }

        Animated.parallel([
            Animated.spring(translateY, {
                toValue: 0,
                ...springPresets.default,
            }),
            Animated.timing(backdropOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start();
    }, [translateY, backdropOpacity, reduceMotion]);

    const closeSheet = useCallback(() => {
        const closeAnimation = reduceMotion
            ? () => {
                translateY.setValue(SCREEN_HEIGHT);
                backdropOpacity.setValue(0);
                onClose();
            }
            : () => {
                Animated.parallel([
                    Animated.timing(translateY, {
                        toValue: SCREEN_HEIGHT,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                    Animated.timing(backdropOpacity, {
                        toValue: 0,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                ]).start(() => onClose());
            };

        closeAnimation();
    }, [translateY, backdropOpacity, reduceMotion, onClose]);

    useEffect(() => {
        if (visible) {
            openSheet();
        }
    }, [visible, openSheet]);

    // Pan responder for swipe-to-dismiss
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return gestureState.dy > 5;
            },
            onPanResponderMove: (_, gestureState) => {
                if (gestureState.dy > 0) {
                    translateY.setValue(gestureState.dy);
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dy > sheetHeight * 0.3 || gestureState.vy > 0.5) {
                    haptics.light();
                    closeSheet();
                } else {
                    Animated.spring(translateY, {
                        toValue: 0,
                        ...springPresets.default,
                    }).start();
                }
            },
        })
    ).current;

    const handleBackdropPress = useCallback(() => {
        if (closeOnBackdropPress) {
            haptics.light();
            closeSheet();
        }
    }, [closeOnBackdropPress, closeSheet, haptics]);

    if (!visible) {
        return null;
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={closeSheet}
            statusBarTranslucent
        >
            <View style={styles.container}>
                {/* Backdrop */}
                <TouchableWithoutFeedback onPress={handleBackdropPress}>
                    <Animated.View
                        style={[
                            styles.backdrop,
                            { opacity: backdropOpacity },
                        ]}
                    />
                </TouchableWithoutFeedback>

                {/* Sheet */}
                <Animated.View
                    style={[
                        styles.sheet,
                        {
                            height: sheetHeight,
                            transform: [{ translateY }],
                        },
                    ]}
                    {...panResponder.panHandlers}
                >
                    {showHandle && (
                        <View style={styles.handleContainer}>
                            <View style={styles.handle} />
                        </View>
                    )}
                    <View style={styles.content}>
                        {children}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.scrim,
    },
    sheet: {
        backgroundColor: colors.surface,
        borderTopLeftRadius: layout.borderRadius.xl,
        borderTopRightRadius: layout.borderRadius.xl,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -4 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
            },
            web: {
                boxShadow: '0px -4px 8px rgba(0,0,0,0.15)',
            } as any,
        }),
    },
    handleContainer: {
        alignItems: 'center',
        paddingTop: spacing.sm,
        paddingBottom: spacing.xs,
    },
    handle: {
        width: 32,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.outlineVariant,
    },
    content: {
        flex: 1,
        padding: spacing.lg,
    },
});
