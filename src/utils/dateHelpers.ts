import {format, formatDistanceToNow, isToday, isYesterday} from 'date-fns';

export function formatTimestamp(date: Date): string {
  return format(date, 'MMM d, yyyy h:mm a');
}

export function formatTime(date: Date): string {
  return format(date, 'h:mm a');
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
}

export function formatRelativeDate(date: Date): string {
  if (isToday(date)) {
    return `Today at ${formatTime(date)}`;
  }
  if (isYesterday(date)) {
    return `Yesterday at ${formatTime(date)}`;
  }
  return formatTimestamp(date);
}

export function timeAgo(date: Date): string {
  return formatDistanceToNow(date, {addSuffix: true});
}
