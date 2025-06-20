import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './shared/services/auth.service';
import { Location } from '@angular/common';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  title = 'vms-app';
  user: any;

  constructor(
    private router: Router,
    public auth: AuthService,
    private location: Location
  ) {}

  ngOnInit(): void {
    console.log('runing app');
    /*this.auth.user$.subscribe(user => {
      console.log('app component init path:', this.location.path());
      console.log('app component init user:', user);

      if (!!user && !user.isAnonymous) {
        this.router.navigate(['/user-account']);
      } else {
        // else if (this.location.path().split('/')[2] !== 'login') {
        // this.auth.anonymousLogin();
        // console.log('eseif',this.location.path().split('/')[2]);
        this.router.navigate(['/auth']);
      }
    });*/
  }
}
