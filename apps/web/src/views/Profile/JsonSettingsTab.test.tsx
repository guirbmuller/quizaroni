// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createLightTheme } from 'shared/theme/themes';
import { DEFAULT_USER_RESPONSE } from 'shared/constants';
import JsonSettingsTab from './JsonSettingsTab';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('state/api/usersAPI', () => ({
    useUpdateUserMetadata: () => ({ mutateAsync: vi.fn() }),
}));

const renderTab = () => render(
    <ThemeProvider theme={createLightTheme()}>
        <JsonSettingsTab userData={DEFAULT_USER_RESPONSE.user} />
    </ThemeProvider>
);

describe('JsonSettingsTab keyboard access', () => {
    it('names the editor and lets Shift+Tab and Escape then Tab leave it', () => {
        renderTab();
        const editor = screen.getByRole('textbox', { name: 'profile.jsonSettingsAccessibleLabel' });
        expect(editor.getAttribute('aria-invalid')).toBe('false');
        expect(screen.getByText('profile.jsonSettingsEscapeHint')).toBeTruthy();
        expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(false);
        expect(fireEvent.keyDown(editor, { key: 'Tab', shiftKey: true })).toBe(true);
        fireEvent.keyDown(editor, { key: 'Escape' });
        expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(true);
    });

    it('links validation errors and the keyboard hint to the editor', () => {
        renderTab();
        const editor = screen.getByRole('textbox', { name: 'profile.jsonSettingsAccessibleLabel' });
        fireEvent.change(editor, { target: { value: '{' } });
        expect(editor.getAttribute('aria-invalid')).toBe('true');
        const descriptions = editor.getAttribute('aria-describedby')!.split(' ');
        expect(descriptions).toHaveLength(2);
        expect(document.getElementById(descriptions[0])?.textContent).toBe(
            'profile.jsonSettingsEscapeHint'
        );
        expect(document.getElementById(descriptions[1])?.textContent).toBeTruthy();
    });
});
