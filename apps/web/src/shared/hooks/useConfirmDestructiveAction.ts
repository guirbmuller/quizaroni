import { INITIAL_CONFIRM_DIALOG_PROPS } from 'shared/constants';
import { useGlobalStore } from 'state/stores/global';

export function useConfirmDestructiveAction(shouldConfirm = true) {
    const setConfirmDialogProps = useGlobalStore(
        (state) => state.setConfirmDialogProps
    );

    return (action: {
        title: string;
        dialogMessage: string;
        confirmButtonText: string;
        onConfirm: () => void;
    }) => {
        if (!shouldConfirm) {
            action.onConfirm();
            return;
        }
        setConfirmDialogProps({
            ...INITIAL_CONFIRM_DIALOG_PROPS,
            ...action,
            open: true,
            destructive: true,
        });
    };
}
