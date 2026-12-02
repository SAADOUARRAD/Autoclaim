import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  input,
} from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-chart-card',
  standalone: true,
  template: `
    <div class="ac-card chart-card">
      <div class="ac-card-header">
        <div>
          <h3 class="ac-card-title">{{ title() }}</h3>
          @if (subtitle()) {
            <p class="ac-card-subtitle">{{ subtitle() }}</p>
          }
        </div>
      </div>
      <div class="chart-card__canvas-wrap" [style.height.px]="height()">
        <canvas #canvasEl></canvas>
      </div>
    </div>
  `,
  styles: [`
    .chart-card {
      display: flex;
      flex-direction: column;

      &__canvas-wrap {
        position: relative;
        width: 100%;
      }
    }
  `],
})
export class ChartCardComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('canvasEl') canvasRef?: ElementRef<HTMLCanvasElement>;

  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly type = input.required<ChartType>();
  readonly labels = input.required<string[]>();
  readonly datasets = input.required<ChartConfiguration['data']['datasets']>();
  readonly height = input<number>(250);

  private chart?: Chart;

  ngAfterViewInit(): void {
    this.renderChart();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.canvasRef) {
      this.renderChart();
    }
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private renderChart(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;

    this.chart?.destroy();

    this.chart = new Chart(canvas, {
      type: this.type(),
      data: {
        labels: this.labels(),
        datasets: this.datasets(),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: this.type() === 'doughnut' ? 'bottom' : 'top',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              font: { family: 'Inter, sans-serif', size: 12 },
            },
          },
        },
        scales:
          this.type() === 'doughnut'
            ? undefined
            : {
                x: { grid: { display: false } },
                y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
              },
      },
    });
  }
}
