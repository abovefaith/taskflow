import { TaskStatusPipe } from './task-status.pipe';

describe('TaskStatusPipe', () => {
  const pipe = new TaskStatusPipe();

  it('maps API status values to human labels', () => {
    expect(pipe.transform('todo')).toBe('To do');
    expect(pipe.transform('in_progress')).toBe('In progress');
    expect(pipe.transform('done')).toBe('Done');
  });

  it('passes unknown values through unchanged', () => {
    expect(pipe.transform('archived')).toBe('archived');
  });
});
