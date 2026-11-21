import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Topbar } from '@app/components';

@Component({
  imports: [RouterOutlet, Topbar],
  selector: 'app-employee',
  styleUrl: './employee.scss',
  templateUrl: './employee.html',
})
export class Employee {}
