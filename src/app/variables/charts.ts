import { ChartConfiguration, ChartOptions, CoreChartOptions } from "chart.js";

// Basic theme colors
export const colors = {
  primary: '#5e72e4',
  primaryLight: 'rgba(94, 114, 228, 0.1)',
  info: '#11cdef',
  success: '#2dce89',
  warning: '#fb6340',
  danger: '#f5365c',
  white: '#FFFFFF',
  gray: '#adb5bd'
};

// Chart.js global defaults for all charts
export const chartGlobalDefaults: ChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        padding: 20,
        font: {
          family: 'Poppins',
          size: 12
        }
      }
    },
    tooltip: {
      mode: 'index',
      intersect: false,
      backgroundColor: 'rgba(33, 37, 41, 0.85)',
      padding: 12,
      caretPadding: 10,
      titleFont: {
        family: 'Poppins',
        size: 13
      },
      bodyFont: {
        family: 'Poppins',
        size: 12
      },
      displayColors: true
    }
  }
};

// Line chart configuration
export const lineChartConfig: ChartConfiguration = {
  type: 'line',
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    datasets: [{
      label: 'Memberships',
      data: [30, 45, 42, 50, 75, 62, 90, 81],
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
      pointBackgroundColor: colors.primary,
      pointBorderColor: colors.white,
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      borderWidth: 3,
      fill: true,
      tension: 0.4
    }]
  },
  options: {
    ...chartGlobalDefaults,
    scales: {
      x: {
        grid: {
          display: false
        }
      },
      y: {
        grid: {
          // Fix: Use dash property instead of borderDash
          color: 'rgba(0, 0, 0, 0.05)'
        },
        ticks: {
          // Modern Chart.js (v3+) format for tick callbacks
          callback: function(value) {
            return value;
          }
        }
      }
    }
  }
};

// Bar chart configuration
export const barChartConfig: ChartConfiguration = {
  type: 'bar',
  data: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{
      label: 'Attendance',
      data: [45, 52, 38, 24, 33, 56, 42],
      backgroundColor: colors.info,
      borderColor: colors.info,
      borderWidth: 1,
      borderRadius: 5,
      maxBarThickness: 20
    }]
  },
  options: {
    ...chartGlobalDefaults,
    scales: {
      x: {
        grid: {
          display: false,
          drawOnChartArea: false
        }
      },
      y: {
        grid: {
          drawOnChartArea: false,
          color: 'rgba(94, 114, 228, 0.1)'
        },
        beginAtZero: true,
        ticks: {
          padding: 10
        }
      }
    }
  }
};

// Doughnut chart configuration
export const doughnutChartConfig: ChartConfiguration = {
  type: 'doughnut',
  data: {
    labels: ['Standard', 'Premium', 'Family', 'Student', 'Senior'],
    datasets: [{
      data: [45, 25, 15, 10, 5],
      backgroundColor: [
        'rgba(94, 114, 228, 0.9)',
        'rgba(45, 206, 137, 0.9)',
        'rgba(251, 99, 64, 0.9)',
        'rgba(17, 205, 239, 0.9)',
        'rgba(255, 214, 0, 0.9)'
      ],
      borderColor: 'rgba(255, 255, 255, 0.6)',
      borderWidth: 2
    }]
  },
  options: {
    ...chartGlobalDefaults,
    // Fix: Use correct DoughnutController options
    plugins: {
      ...chartGlobalDefaults.plugins,
      tooltip: {
        ...chartGlobalDefaults.plugins?.tooltip,
        callbacks: {
          label: function(context: any) {
            const label = context.label || '';
            const value = context.raw || 0;
            const total = context.dataset.data.reduce((acc: number, data: number) => acc + data, 0);
            const percentage = Math.round((value / total) * 100);
            return `${label}: ${percentage}% (${value})`;
          }
        }
      }
    },
    // Added type assertion to fix cutout property error
    cutout: '65%' as any
  } as any
};

// Helper function to create a revenue chart
export function createRevenueChartConfig(labels: string[], subscriptionData: number[], oneTimeData: number[]): ChartConfiguration {
  return {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Subscriptions',
          data: subscriptionData,
          borderColor: colors.success,
          backgroundColor: 'rgba(45, 206, 137, 0.1)',
          pointBackgroundColor: colors.success,
          pointBorderColor: colors.white,
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 3,
          fill: true,
          tension: 0.4
        },
        {
          label: 'One-time',
          data: oneTimeData,
          borderColor: 'rgba(45, 206, 137, 0.5)',
          backgroundColor: 'rgba(45, 206, 137, 0.05)',
          pointBackgroundColor: 'rgba(45, 206, 137, 0.5)',
          pointBorderColor: colors.white,
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 3,
          fill: true,
          tension: 0.4
        }
      ]
    },
    options: {
      ...chartGlobalDefaults,
      scales: {
        x: {
          grid: {
            display: false
          }
        },
        y: {
          grid: {
            // Fix: Use setLineDash in rendering instead of borderDash
            color: 'rgba(0, 0, 0, 0.05)'
          },
          ticks: {
            callback: function(value) {
              return '$' + (value as number).toLocaleString();
            }
          }
        }
      },
      plugins: {
        ...chartGlobalDefaults.plugins,
        tooltip: {
          ...chartGlobalDefaults.plugins?.tooltip,
          callbacks: {
            label: function(context: any) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              if (context.parsed.y !== null) {
                label += new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0
                }).format(context.parsed.y);
              }
              return label;
            }
          }
        }
      }
    }
  };
}

// Helper function to create an activity chart
export function createActivityChartConfig(labels: string[], checkinData: number[], newMemberData: number[]): ChartConfiguration {
  return {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Check-ins',
          data: checkinData,
          backgroundColor: 'rgba(94, 114, 228, 0.9)',
          borderColor: 'rgba(94, 114, 228, 1)',
          borderWidth: 1,
          borderRadius: 5,
          maxBarThickness: 20
        },
        {
          label: 'New Members',
          data: newMemberData,
          backgroundColor: 'rgba(130, 94, 228, 0.6)',
          borderColor: 'rgba(130, 94, 228, 0.8)',
          borderWidth: 1,
          borderRadius: 5,
          maxBarThickness: 20
        }
      ]
    },
    options: {
      ...chartGlobalDefaults,
      scales: {
        x: {
          grid: {
            display: false,
            drawOnChartArea: false
          }
        },
        y: {
          grid: {
            drawOnChartArea: false,
            color: 'rgba(94, 114, 228, 0.1)'
          },
          beginAtZero: true,
          ticks: {
            padding: 10
          }
        }
      }
    }
  };
}