// @vitest-environment jsdom
import { expect, it, vi } from 'vite-plus/test';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import {
    DEFAULT_NOTIFICATION_PREFERENCES,
    DEFAULT_USER_RESPONSE,
} from 'shared/constants';
import { createLightTheme } from 'shared/theme/themes';
import NotificationsDialog from './NotificationsDialog';

const mutate = vi.hoisted(() => vi.fn());
vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('state/api/usersAPI', () => ({
    useGetUser: () => ({
        data: {
            user: {
                ...DEFAULT_USER_RESPONSE.user,
                metadata: {
                    ...DEFAULT_USER_RESPONSE.user.metadata,
                    notifications: {
                        ...DEFAULT_NOTIFICATION_PREFERENCES,
                        enabled: true,
                    },
                },
            },
        },
    }),
    useUpdateNotificationPreferences: () => ({ mutate }),
}));

it('moves focus and selection between notification modes with the arrow keys', () => {
    render(
        <ThemeProvider theme={createLightTheme()}>
            <NotificationsDialog open onClose={vi.fn()} />
        </ThemeProvider>
    );

    const group = screen.getByRole('radiogroup', {
        name: 'dialogs.notifications.modes.title',
    });
    const regular = within(group).getByRole('radio', {
        name: 'dialogs.notifications.modes.regular',
    });
    const calm = within(group).getByRole('radio', {
        name: 'dialogs.notifications.modes.calm',
    });
    expect(regular.getAttribute('aria-checked')).toBe('true');
    expect(regular.tabIndex).toBe(0);
    expect(calm.tabIndex).toBe(-1);

    regular.focus();
    fireEvent.keyDown(regular, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(calm);
    expect(regular.getAttribute('aria-checked')).toBe('false');
    expect(calm.getAttribute('aria-checked')).toBe('true');
    expect(calm.querySelector('[data-testid="CheckIcon"]')).toBeTruthy();
    expect(mutate).toHaveBeenCalledWith(
        expect.objectContaining({
            updates: expect.objectContaining({ mode: 'calm' }),
        }),
        expect.anything()
    );
});
