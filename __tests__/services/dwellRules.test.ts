import {calculateStatus, calculateDurationMinutes} from '../../src/utils/dwellRules';

describe('calculateStatus', () => {
  it('returns "ignored" for duration less than 2 minutes', () => {
    expect(calculateStatus(0)).toBe('ignored');
    expect(calculateStatus(0.5)).toBe('ignored');
    expect(calculateStatus(1)).toBe('ignored');
    expect(calculateStatus(1.9)).toBe('ignored');
    expect(calculateStatus(1.99)).toBe('ignored');
  });

  it('returns "partial" for duration between 2 and 30 minutes', () => {
    expect(calculateStatus(2)).toBe('partial');
    expect(calculateStatus(2.1)).toBe('partial');
    expect(calculateStatus(15)).toBe('partial');
    expect(calculateStatus(29)).toBe('partial');
    expect(calculateStatus(29.9)).toBe('partial');
  });

  it('returns "present" for duration 30 minutes or more', () => {
    expect(calculateStatus(30)).toBe('present');
    expect(calculateStatus(30.1)).toBe('present');
    expect(calculateStatus(60)).toBe('present');
    expect(calculateStatus(480)).toBe('present');
  });

  it('handles exact boundary values correctly', () => {
    // Exactly 2 minutes = partial (not ignored)
    expect(calculateStatus(2)).toBe('partial');
    // Exactly 30 minutes = present (not partial)
    expect(calculateStatus(30)).toBe('present');
  });

  it('accepts custom thresholds', () => {
    const config = {ignoreThresholdMinutes: 5, partialThresholdMinutes: 60};
    expect(calculateStatus(3, config)).toBe('ignored');
    expect(calculateStatus(5, config)).toBe('partial');
    expect(calculateStatus(30, config)).toBe('partial');
    expect(calculateStatus(60, config)).toBe('present');
    expect(calculateStatus(120, config)).toBe('present');
  });
});

describe('calculateDurationMinutes', () => {
  it('calculates duration between two dates', () => {
    const checkIn = new Date('2026-01-01T09:00:00Z');
    const checkOut = new Date('2026-01-01T09:30:00Z');
    expect(calculateDurationMinutes(checkIn, checkOut)).toBe(30);
  });

  it('returns 0 for same time', () => {
    const time = new Date('2026-01-01T09:00:00Z');
    expect(calculateDurationMinutes(time, time)).toBe(0);
  });

  it('handles fractional minutes', () => {
    const checkIn = new Date('2026-01-01T09:00:00Z');
    const checkOut = new Date('2026-01-01T09:01:30Z'); // 1.5 minutes
    expect(calculateDurationMinutes(checkIn, checkOut)).toBe(1.5);
  });
});
