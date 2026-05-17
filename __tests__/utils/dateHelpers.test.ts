import {
  formatTime,
  formatDuration,
  formatRelativeDate,
  formatTimestamp,
} from '../../src/utils/dateHelpers';

describe('formatDuration', () => {
  it('formats minutes only', () => {
    expect(formatDuration(15)).toBe('15m');
    expect(formatDuration(1)).toBe('1m');
    expect(formatDuration(0)).toBe('0m');
  });

  it('formats hours and minutes', () => {
    expect(formatDuration(60)).toBe('1h 0m');
    expect(formatDuration(90)).toBe('1h 30m');
    expect(formatDuration(150)).toBe('2h 30m');
  });

  it('rounds fractional minutes', () => {
    expect(formatDuration(45.7)).toBe('46m');
    expect(formatDuration(61.3)).toBe('1h 1m');
  });
});

describe('formatTime', () => {
  it('formats date to time string', () => {
    const date = new Date('2026-01-15T14:30:00');
    const result = formatTime(date);
    expect(result).toMatch(/2:30 PM/i);
  });
});

describe('formatTimestamp', () => {
  it('formats date with full timestamp', () => {
    const date = new Date('2026-06-15T14:30:00');
    const result = formatTimestamp(date);
    expect(result).toContain('Jun');
    expect(result).toContain('15');
    expect(result).toContain('2026');
  });
});

describe('formatRelativeDate', () => {
  it('shows "Today at" for today', () => {
    const now = new Date();
    now.setHours(10, 30, 0, 0);
    const result = formatRelativeDate(now);
    expect(result).toContain('Today at');
  });

  it('shows "Yesterday at" for yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(10, 30, 0, 0);
    const result = formatRelativeDate(yesterday);
    expect(result).toContain('Yesterday at');
  });

  it('shows full timestamp for older dates', () => {
    const old = new Date('2026-01-01T09:00:00');
    const result = formatRelativeDate(old);
    expect(result).toContain('Jan');
    expect(result).toContain('2026');
  });
});
