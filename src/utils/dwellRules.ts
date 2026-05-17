import type {AttendanceStatus, DwellRuleConfig} from '../types';
import {DWELL_CONFIG} from '../config/geolocation';

const DEFAULT_CONFIG: DwellRuleConfig = {
  ignoreThresholdMinutes: DWELL_CONFIG.ignoreThresholdMinutes,
  partialThresholdMinutes: DWELL_CONFIG.partialThresholdMinutes,
};

export function calculateStatus(
  durationMinutes: number,
  config: DwellRuleConfig = DEFAULT_CONFIG,
): AttendanceStatus {
  if (durationMinutes < config.ignoreThresholdMinutes) {
    return 'ignored';
  }
  if (durationMinutes < config.partialThresholdMinutes) {
    return 'partial';
  }
  return 'present';
}

export function calculateDurationMinutes(
  checkInTime: Date,
  checkOutTime: Date,
): number {
  return (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60);
}
