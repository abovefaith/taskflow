import { TaskStatusPipe } from './task-status.pipe';

describe('TaskStatusPipe', () => {
  let pipe: TaskStatusPipe;

  beforeEach(() => {
    pipe = new TaskStatusPipe();
  });

  it('should add emoji to status', () => {
    expect(pipe.transform('Pending')).toBe('⏳ Pending');
    expect(pipe.transform('In Progress')).toBe('🔄 In Progress');
    expect(pipe.transform('Complete')).toBe('✅ Complete');
  });

  it('should handle unknown status', () => {
    expect(pipe.transform('Unknown')).toBe(' Unknown');
  });
});
