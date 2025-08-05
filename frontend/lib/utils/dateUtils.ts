import { format, parseISO, isValid, differenceInYears, startOfDay, endOfDay, addDays, subDays } from 'date-fns';

/**
 * Format date to display string
 */
export function formatDate(date: string | Date, formatStr: string = 'MMM dd, yyyy'): string {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return isValid(dateObj) ? format(dateObj, formatStr) : 'Invalid Date';
  } catch {
    return 'Invalid Date';
  }
}

/**
 * Format date for API consumption (ISO string)
 */
export function formatDateForAPI(date: string | Date): string {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return isValid(dateObj) ? dateObj.toISOString() : '';
  } catch {
    return '';
  }
}

/**
 * Calculate age from date of birth
 */
export function calculateAge(dateOfBirth: string | Date): number {
  try {
    const birthDate = typeof dateOfBirth === 'string' ? parseISO(dateOfBirth) : dateOfBirth;
    return isValid(birthDate) ? differenceInYears(new Date(), birthDate) : 0;
  } catch {
    return 0;
  }
}

/**
 * Get age display string
 */
export function getAgeDisplay(dateOfBirth: string | Date): string {
  const age = calculateAge(dateOfBirth);
  return age > 0 ? `${age} years` : 'Unknown';
}

/**
 * Get relative time string
 */  
export function getRelativeTime(date: string | Date): string {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    if (!isValid(dateObj)) return 'Unknown';

    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - dateObj.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) return `${diffInWeeks}w ago`;
    
    return formatDate(dateObj, 'MMM dd, yyyy');
  } catch {
    return 'Unknown';
  }
}

/**
 * Get date range for calendar views
 */
export function getDateRange(currentDate: Date, view: 'day' | 'week' | 'month' | 'year') {
  const start = startOfDay(currentDate);
  
  switch (view) {
    case 'day':
      return {
        start,
        end: endOfDay(currentDate)
      };
    case 'week':
      return {
        start: subDays(start, start.getDay()),
        end: endOfDay(addDays(start, 6 - start.getDay()))
      };
    case 'month':
      const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      return {
        start: startOfDay(firstDay),
        end: endOfDay(lastDay)
      };
    case 'year':
      return {
        start: startOfDay(new Date(currentDate.getFullYear(), 0, 1)),
        end: endOfDay(new Date(currentDate.getFullYear(), 11, 31))
      };
    default:
      return { start, end: endOfDay(currentDate) };
  }
}

/**
 * Check if date is today
 */
export function isToday(date: string | Date): boolean {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    const today = new Date();
    return isValid(dateObj) && 
           dateObj.getDate() === today.getDate() &&
           dateObj.getMonth() === today.getMonth() &&
           dateObj.getFullYear() === today.getFullYear();
  } catch {
    return false;
  }
}

/**
 * Check if date is in the future
 */
export function isFuture(date: string | Date): boolean {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return isValid(dateObj) && dateObj > new Date();
  } catch {
    return false;
  }
}

/**
 * Get time slots for appointment scheduling
 */
export function getTimeSlots(
  startTime: string = '09:00',
  endTime: string = '17:00',
  interval: number = 30
): string[] {
  const slots: string[] = [];
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);
  
  let currentHour = startHour;
  let currentMinute = startMinute;
  
  while (currentHour < endHour || (currentHour === endHour && currentMinute < endMinute)) {
    const timeString = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
    slots.push(timeString);
    
    currentMinute += interval;
    if (currentMinute >= 60) {
      currentHour++;
      currentMinute -= 60;
    }
  }
  
  return slots;
}