import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent {
  notificationMenuItem = [
    {
      title: 'New Message',
      date: '1/5/2023',
    },
    {
      title: 'New Message',
      date: '1/5/2023',
    },
    {
      title: 'New Message',
      date: '1/5/2023',
    },
  ];

  constructor(private router: Router) {}

  logout() {
    localStorage.clear();
    this.router.navigate(['/login']);
  }
}
