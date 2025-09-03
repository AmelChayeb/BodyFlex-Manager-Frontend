import { Chart } from "chart.js";

// Basic theme colors
const colors = {
  primary: '#5e72e4',
  info: '#11cdef',
  success: '#2dce89',
  warning: '#fb6340',
  danger: '#f5365c',
  white: '#FFFFFF',
  gray: '#adb5bd'
};

// Parse options helper function
export const parseOptions = (parent: any, options: { [x: string]: any; defaults?: { global: { responsive: boolean; maintainAspectRatio: boolean; defaultFontFamily: string; defaultFontSize: number; defaultFontColor: string; tooltips: { enabled: boolean; mode: string; intersect: boolean; }; legend: { position: string; labels: { padding: number; }; }; }; }; }) => {
  for (var item in options) {
    if (typeof options[item] !== 'object') {
      parent[item] = options[item];
    } else {
      parseOptions(parent[item], options[item]);
    }
  }
};

// Basic chart options
export function chartOptions() {
  return {
    defaults: {
      global: {
        responsive: true,
        maintainAspectRatio: false,
        defaultFontFamily: 'Arial, sans-serif',
        defaultFontSize: 13,
        defaultFontColor: '#666',
        tooltips: {
          enabled: true,
          mode: 'index',
          intersect: false,
        },
        legend: {
          position: 'bottom',
          labels: {
            padding: 16
          }
        }
      }
    }
  };
}

// Line chart example
export const chartExample1 = {
  options: {
    scales: {
      yAxes: [{
        gridLines: {
          color: '#e9ecef',
          zeroLineColor: '#e9ecef',
        },
        
        
      }]
    }
  },
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    datasets: [{
      label: 'Memberships',
      data: [30, 45, 42, 50, 75, 62, 90, 81],
      borderColor: colors.primary,
      backgroundColor: 'rgba(94, 114, 228, 0.1)',
      pointBackgroundColor: colors.primary
    }]
  }
};

// Bar chart example
export const chartExample2 = {
  options: {
    scales: {
      yAxes: [{
    
      }]
    }
  },
  data: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{
      label: 'Attendance',
      data: [45, 52, 38, 24, 33, 56, 42],
      backgroundColor: colors.info
    }]
  }
};