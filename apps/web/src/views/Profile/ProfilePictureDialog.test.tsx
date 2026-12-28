// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createLightTheme } from 'shared/theme/themes';
import { DEFAULT_USER_DATA } from 'shared/constants';
import * as avatarUtils from 'utilities/avatarUtils';
import ProfilePictureDialog from './ProfilePictureDialog';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (k: string) => k }),
}));

vi.mock('react-toastify', () => ({
    toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('state/api/usersAPI', () => ({
    useUpdateUserMetadata: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useUploadProfilePicture: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const renderDialog = () =>
    render(
        <ThemeProvider theme={createLightTheme()}>
            <ProfilePictureDialog
                open
                onClose={vi.fn()}
                userData={{ ...DEFAULT_USER_DATA, userUUID: 'user-1' }}
            />
        </ThemeProvider>
    );

describe('ProfilePictureDialog', () => {
    it('offers the upload', () => {
        renderDialog();
        expect(
            screen.getByText('profilePictureDialog.presetAvatars')
        ).toBeTruthy();
        expect(
            screen.getByText('profilePictureDialog.uploadCustomImage')
        ).toBeTruthy();
        expect(
            screen.getByRole('button', {
                name: 'profilePictureDialog.chooseFile',
            })
        ).toBeTruthy();
    });

    it('puts one avatar in the tab order and selects presets using the keyboard', () => {
        renderDialog();
        const group = screen.getByRole('radiogroup', {
            name: 'profilePictureDialog.presetAvatars',
        });
        const [first, second] = within(group).getAllByRole('radio');
        if (!first || !second) throw new Error('Expected two avatar options');
        expect(
            within(group)
                .getAllByRole('radio')
                .filter((radio) => radio.tabIndex === 0)
        ).toEqual([first]);
        expect(first.getAttribute('aria-checked')).toBe('false');

        first.focus();
        fireEvent.keyDown(first, { key: ' ' });
        expect(first.getAttribute('aria-checked')).toBe('true');

        fireEvent.keyDown(first, { key: 'ArrowRight' });
        expect(document.activeElement).toBe(second);
        expect(second.getAttribute('aria-checked')).toBe('true');
        expect(second.querySelector('[data-testid="CheckIcon"]')).toBeTruthy();
        expect(first.tabIndex).toBe(-1);
    });

    it('generates avatar URLs once, not on every render', () => {
        const generateSpy = vi.spyOn(avatarUtils, 'generateDiceBearUrl');
        try {
            renderDialog();
            // 5 styles x 8 seeds = 40 preset avatars.
            expect(generateSpy.mock.calls.length).toBe(40);

            // Selecting a preset re-renders the dialog; no avatar
            // URLs should be regenerated.
            fireEvent.click(screen.getByAltText('Adventurer 1'));
            expect(generateSpy.mock.calls.length).toBe(40);
        } finally {
            generateSpy.mockRestore();
        }
    });
});
