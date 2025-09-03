import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnInit } from '@angular/core';
import { Chart } from 'chart.js';

@Component({
  selector: 'app-dashboard',
    standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit, AfterViewInit {
  public clicked: boolean = true;
  public clicked1: boolean = false;
  
  // Chart data
  public data: any;
  public datasets: any[] = [
    {
      label: 'Performance',
      data: [0, 20, 10, 30, 15, 40, 20, 60, 60]
    },
    {
      label: 'Performance',
      data: [0, 10, 30, 40, 20, 25, 30, 50, 70]
    }
  ];
  
  constructor() { }
  
  ngOnInit() {
    this.data = this.datasets[0];
    
    // Add animation delay to rows
    setTimeout(() => {
      document.querySelectorAll('.row > div').forEach((item, index) => {
        (item as HTMLElement).style.setProperty('--animation-order', index.toString());
      });
    }, 100);
  }
  
  ngAfterViewInit() {
    this.createCharts();
  }
  
  createCharts() {
    // Sales chart
    const salesChart = new Chart(document.getElementById('chart-sales') as HTMLCanvasElement, {
      type: 'line',
      data: {
        labels: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        datasets: [{
          label: 'Sales',
          data: this.data.data,
          borderColor: 'rgba(255, 255, 255, 0.8)',
          tension: 0.4,
          pointBackgroundColor: '#5e72e4',
          pointBorderColor: 'rgba(255, 255, 255, 0)',
          pointBorderWidth: 2,
          pointRadius: 4,
          fill: true,
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
    
    // Orders chart
    const ordersChart = new Chart(document.getElementById('chart-orders') as HTMLCanvasElement, {
      type: 'bar',
      data: {
        labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        datasets: [{
          label: 'Orders',
          data: [25, 20, 30, 22, 17, 29],
          backgroundColor: '#5e72e4',
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
  
  updateOptions() {
    // Update chart when switching between month/week
    this.createCharts();
  }
}