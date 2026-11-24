export function utcDay(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
export function canCompleteTask(taskDay: string, completed: boolean, date = new Date()) {
  return taskDay === utcDay(date) && !completed;
}
