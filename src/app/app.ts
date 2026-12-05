import { Component, signal } from '@angular/core';
import { ProjectList } from './features/projects/components/project-list/project-list';
import { UserList } from './features/users/components/user-list/user-list';
import { Header } from './shared/components/header/header';
import { ToastContainer } from './shared/components/toast-container/toast-container';
import { RecentProjects } from './features/projects/components/recent-projects/recent-projects';
import { ViewToggle } from './shared/components/view-toggle/view-toggle';

@Component({
  selector: 'app-root',
  imports: [ProjectList, UserList, ViewToggle, Header, ToastContainer, RecentProjects],
  templateUrl: './app.html',
})
export class App {
  view = signal<'tasks' | 'users'>('tasks');

  onViewChange(value: string): void {
    this.view.set(value === 'users' ? 'users' : 'tasks');
  }
}
