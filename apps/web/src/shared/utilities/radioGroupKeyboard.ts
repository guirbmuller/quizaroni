import type { KeyboardEvent } from 'react';

const arrowDirection = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
} as const;

export function handleRadioGroupKeyDown(event: KeyboardEvent<HTMLElement>) {
    const target = event.target;
    if (
        !(target instanceof HTMLElement) ||
        target.getAttribute('role') !== 'radio'
    )
        return;

    if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        target.click();
        return;
    }

    const direction = arrowDirection[event.key as keyof typeof arrowDirection];
    if (!direction) return;
    const radios = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')
    );
    const index = radios.indexOf(target);
    if (index === -1) return;

    event.preventDefault();
    const next = radios[(index + direction + radios.length) % radios.length];
    if (!next) return;
    next.focus();
    next.click();
}
