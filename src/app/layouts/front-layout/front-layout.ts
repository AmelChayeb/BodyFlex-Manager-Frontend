import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import {  SidebarComponent } from '../../components/sidebar/sidebar';
import { Footer } from '../../components/footer/footer';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-front-layout',  standalone: true,
imports: [RouterModule, CommonModule, Footer, SidebarComponent,Navbar ],
  templateUrl: './front-layout.html',
  styleUrl: './front-layout.css'
})
export class FrontLayout {
   sidebarCollapsed = false;
constructor() { }
  ngOnInit(): void {

  }
}
