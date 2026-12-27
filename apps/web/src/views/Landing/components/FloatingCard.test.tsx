// @vitest-environment jsdom
import { expect, it, vi } from 'vite-plus/test';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createLightTheme } from 'shared/theme/themes';
import FloatingCard from './FloatingCard';

const motionProps = vi.hoisted(() => vi.fn());
let reducedMotion = false;
vi.mock('framer-motion', () => ({
    useReducedMotion: () => reducedMotion,
    m: {
        div: ({ children, ...props }: React.PropsWithChildren) => {
            motionProps(props);
            return <div>{children}</div>;
        },
    },
}));

it.each([true, false])('uses floating keyframes only with motion enabled (reduced: %s)', (reduce) => {
    reducedMotion = reduce;
    const theme = createLightTheme();
    render(
        <ThemeProvider theme={theme}>
            <FloatingCard title="Title" label="Label" rotate={5} />
        </ThemeProvider>
    );

    const [props] = motionProps.mock.lastCall!;
    if (reduce) {
        expect(props.initial.y).toBe(0);
        expect(props.animate).toEqual({ opacity: 1 });
    } else {
        expect(props.animate.y).toEqual([0, -0.75, 0]);
        expect(props.animate.rotate).toEqual([5, 6.2, 5]);
        expect(props.transition.rotate.repeat).toBe(Infinity);
    }
});
