import { Component } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, MatToolbarModule],
  template: `<mat-toolbar><a routerLink="/">DeshAgro order and challan</a></mat-toolbar><main><router-outlet /></main>`,
})
export class App {}
