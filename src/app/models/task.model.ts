export interface Task {
  id: number;
  title: string;
  status: 'Pending' | 'In Progress' | 'Complete';
  priority: 'Low' | 'Medium' | 'High';
}
