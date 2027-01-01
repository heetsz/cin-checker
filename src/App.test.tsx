// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
  else Reflect.deleteProperty(navigator, 'clipboard');
  if (originalCreateObjectUrl) Object.defineProperty(URL, 'createObjectURL', originalCreateObjectUrl);
  else Reflect.deleteProperty(URL, 'createObjectURL');
});

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('FileSure checker UI', () => {
  it('handles whitespace, mixed sample results, filters, and clear', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByRole('textbox', { name: 'Identifiers, one per line' });
    const check = screen.getByRole('button', { name: 'Check identifiers' });

    expect((check as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(input, { target: { value: '  \r\n\t ' } });
    expect((check as HTMLButtonElement).disabled).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Mixed list' }));
    await user.click(check);
    expect(document.querySelectorAll('.result-card')).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: 'LLPIN' }));
    expect(document.querySelectorAll('.result-card')).toHaveLength(1);
    expect(screen.queryByText('Listing status')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Clear results' }));
    expect((input as HTMLTextAreaElement).value).toBe('');
    expect(document.querySelector('.results-section')).toBeNull();
  });

  it('checks on Ctrl+Enter and reports precise LLPIN separator errors', () => {
    render(<App />);
    const input = screen.getByRole('textbox', { name: 'Identifiers, one per line' });
    fireEvent.change(input, { target: { value: 'AAA--1234' } });
    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true });

    expect(screen.getByText('LLPIN may have one hyphen only between the three-letter prefix and four-digit suffix.')).toBeTruthy();
    expect(screen.getByText('LLPIN suffix must contain exactly four ASCII digits.')).toBeTruthy();
  });

  it('limits rendered results to a page while retaining the full batch', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByRole('textbox', { name: 'Identifiers, one per line' });
    fireEvent.change(input, { target: { value: Array(26).fill('AAA1234').join('\n') } });
    await user.click(screen.getByRole('button', { name: 'Check identifiers' }));

    expect(document.querySelectorAll('.result-card')).toHaveLength(25);
    expect(document.querySelector('.results-summary')?.textContent).toContain('Showing 1–25 of 26 filtered (26 total).');

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(document.querySelectorAll('.result-card')).toHaveLength(1);
    expect(screen.getByText('Page 2 of 2')).toBeTruthy();
  });

  it('surfaces clipboard and export failures', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('permission denied')) },
    });
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => { throw new Error('blob creation failed'); }),
    });
    render(<App />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Identifiers, one per line' }), { target: { value: 'AAA1234' } });
    await user.click(screen.getByRole('button', { name: 'Check identifiers' }));

    await user.click(screen.getByRole('button', { name: 'Copy IDs' }));
    await waitFor(() => expect(document.querySelector('.notice')?.textContent).toContain('permission denied'));
    await user.click(screen.getByRole('button', { name: 'Download CSV' }));
    await waitFor(() => expect(document.querySelector('.notice')?.textContent).toContain('blob creation failed'));
  });
});
