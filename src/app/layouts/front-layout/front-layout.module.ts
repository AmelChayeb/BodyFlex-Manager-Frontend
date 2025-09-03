import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FrontLayoutRoutingModule } from './front-layout-routing.module';
import { FrontLayout } from './front-layout';


@NgModule({
  imports: [
    CommonModule,
    FrontLayoutRoutingModule,
    FrontLayout
   
  ]
})
export class FrontLayoutModule { }
