// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import { createLightTheme } from 'shared/theme/themes';
import {
    DEFAULT_USER_RESPONSE,
    EMPTY_CARD,
    INITIAL_CONFIRM_DIALOG_PROPS,
} from 'shared/constants';
import type { Studyset, User } from 'shared/types';
import { useGlobalStore } from 'state/stores/global';
import { useAIChatStore } from 'state/stores/aiChat';
import NotesList from 'views/ViewStudySet/NotesDrawer/NotesList';
import AIChatDrawer from 'views/ViewStudySet/AIChatPanel/AIChatDrawer';
import AISettingsTab from 'views/Profile/AISettingsTab';
import GlobalConfirmDialog from './GlobalConfirmDialog';

const services = vi.hoisted(() => ({
    deleteNote: vi.fn(),
    clearConversation: vi.fn(),
    deleteApiKey: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('react-toastify', () => ({
    toast: { success: services.success, error: services.error },
}));
vi.mock('state/api/studysetsAPI', () => {
    const useUnusedMutation = () => ({ mutate: vi.fn() });
    return {
        useDeleteNote: () => ({ mutate: services.deleteNote }),
        useDeleteStudyset: useUnusedMutation,
        useDuplicateStudyset: useUnusedMutation,
        useBatchDeleteStudysets: useUnusedMutation,
        useBatchDuplicateStudysets: useUnusedMutation,
    };
});
vi.mock('state/api/usersAPI', () => ({
    useGetUser: () => ({ data: { user } }),
    useUpdateUserMetadata: () => ({ mutate: vi.fn() }),
}));
vi.mock('shared/ai/aiChatStorage', () => ({
    loadConversation: async () => [],
    saveConversation: vi.fn(),
    clearConversation: services.clearConversation,
}));
vi.mock('shared/ai/aiKeyStorage', () => ({
    getApiKey: async () => null,
    hasApiKey: () => true,
    saveApiKey: vi.fn(),
    deleteApiKey: services.deleteApiKey,
}));

const theme = createLightTheme();
let user: User;
const card = {
    ...EMPTY_CARD,
    cardUUID: 'card-1',
    notes: [{ noteUUID: 'note-1', text: 'Saved note' }],
};
const studyset = { studysetUUID: 'set-1' } as Studyset;
const renderWithConfirm = (view: React.ReactNode) =>
    render(
        <MemoryRouter>
            <ThemeProvider theme={theme}>
                {view}
                <GlobalConfirmDialog />
            </ThemeProvider>
        </MemoryRouter>
    );

const cases = [
    {
        button: 'notesDrawer.deleteNote',
        message: 'notesDrawer.confirmDeleteNote',
        confirm: 'buttons.delete',
        action: services.deleteNote,
        args: [{ studysetUUID: 'set-1', cardUUID: 'card-1', noteUUID: 'note-1' }],
        view: () => (
            <NotesList
                card={card}
                currentEditKey=""
                handleEditNoteBlur={vi.fn()}
                handleEditingNoteToggle={vi.fn()}
                studysetUUID="set-1"
            />
        ),
    },
    {
        button: 'aiChat.messages.clearChat',
        message: 'aiChat.messages.clearChatConfirm',
        confirm: 'aiChat.messages.clearChat',
        action: services.clearConversation,
        args: ['set-1'],
        view: () => <AIChatDrawer selectedStudyset={studyset} />,
    },
    {
        button: 'aiSettings.deleteKey',
        message: 'aiSettings.confirmDeleteKey',
        confirm: 'aiSettings.deleteKey',
        action: services.deleteApiKey,
        args: ['openai'],
        view: () => <AISettingsTab userData={user} />,
    },
];

beforeEach(() => {
    vi.clearAllMocks();
    services.deleteApiKey.mockResolvedValue(undefined);
    user = {
        ...DEFAULT_USER_RESPONSE.user,
        userUUID: 'user-1',
        metadata: {
            ...DEFAULT_USER_RESPONSE.user.metadata,
            confirmDestructiveActions: undefined,
            aiProvider: 'openai',
            aiModel: 'gpt-5.5',
        },
    };
});
afterEach(() => {
    cleanup();
    useGlobalStore.getState().setConfirmDialogProps(INITIAL_CONFIRM_DIALOG_PROPS);
    useAIChatStore.getState().reset();
});

describe.each(cases)('$button', ({ action, args, button, confirm, message, view }) => {
    it('asks by default, respects cancel, and runs only after confirmation', async () => {
        renderWithConfirm(view());
        const trigger = await screen.findByRole('button', { name: button });
        fireEvent.click(trigger);
        let dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByText(message)).toBeTruthy();
        expect(action).not.toHaveBeenCalled();
        fireEvent.click(dialog.getByRole('button', { name: 'buttons.cancel' }));
        expect(action).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

        fireEvent.click(trigger);
        dialog = within(await screen.findByRole('dialog'));
        fireEvent.click(dialog.getByRole('button', { name: confirm }));
        expect(action).toHaveBeenCalledExactlyOnceWith(...args);
    });

    it('runs immediately when confirmations are disabled', async () => {
        user.metadata.confirmDestructiveActions = false;
        renderWithConfirm(view());
        fireEvent.click(await screen.findByRole('button', { name: button }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(action).toHaveBeenCalledExactlyOnceWith(...args);
    });
});

it.each([
    [true, 'aiSettings.keyDeleted', services.success],
    [false, 'aiSettings.deleteKeyFailed', services.error],
])('reports the result of API key deletion (success: %s)', async (success, message, notify) => {
    user.metadata.confirmDestructiveActions = false;
    if (!success) services.deleteApiKey.mockRejectedValueOnce(new Error('storage unavailable'));
    renderWithConfirm(<AISettingsTab userData={user} />);
    fireEvent.click(await screen.findByRole('button', { name: 'aiSettings.deleteKey' }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith(message));
});
