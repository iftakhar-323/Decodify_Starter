/** Easter-egg replies. Checked before parseCommand. */
export function secretReply(text: string): string | null {
  const trimmed = text.trim().toLowerCase();
  if (!trimmed) return null;

  if (trimmed === 'help') return 'FREEZE, BRIDGE, OPEN, FLOAT, DISARM. Or just ask nicely.';
  if (trimmed === 'whoami') return 'BIT. One of two possible values.';
  if (trimmed === 'sudo' || trimmed.startsWith('sudo ')) {
    return 'You are not in the sudoers file. I checked. Twice.';
  }
  if (trimmed === 'rm -rf /') return 'Please. I live here.';
  if (trimmed === 'hello' || trimmed === 'hi') return 'Hello, world. Sorry. Habit.';
  if (trimmed === 'exit') return 'The exit is to the right. It always is.';
  if (trimmed === '42') return 'Correct. Now what was the question?';
  return null;
}
