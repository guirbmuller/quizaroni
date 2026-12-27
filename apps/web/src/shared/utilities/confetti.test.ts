import { describe, expect, it, vi } from 'vite-plus/test';

const confettiMock = vi.hoisted(() => vi.fn());
vi.mock('canvas-confetti', () => ({ default: confettiMock }));

import { fireConfetti } from './confetti';

describe('fireConfetti', () => {
    it('disables confetti for reduced-motion preferences', async () => {
        fireConfetti({ particleCount: 3, disableForReducedMotion: false });
        await vi.waitFor(() => expect(confettiMock).toHaveBeenCalled());
        expect(confettiMock).toHaveBeenCalledWith({
            particleCount: 3,
            disableForReducedMotion: true,
        });
    });
});
