import { Alert, Platform } from 'react-native';

// react-native-web's Alert.alert is an empty function, so on web every dialog (and the action
// behind its buttons) silently did nothing. These fall back to the browser's own dialogs there.

const isWeb = Platform.OS === 'web';

/** Simple message with an OK button. */
export function notify(title: string, message?: string) {
  if (isWeb) {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
};

/** Two-button confirmation. Calls `onConfirm` only when the user agrees. */
export function confirmAction({ title, message, confirmLabel, cancelLabel = 'Cancel', destructive, onConfirm }: ConfirmOptions) {
  if (isWeb) {
    if (window.confirm(message ? `${title}\n\n${message}` : title)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
