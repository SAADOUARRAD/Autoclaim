import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ContractPdfDocument } from '../../core/models/rag.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-admin-documents',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, LucideAngularModule, StatusBadgeComponent],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Documents contractuels & Indexation RAG</h1>
        <p>Importez les conditions générales PDF et suivez leur découpage vectoriel pour l'assistant IA.</p>
      </div>
      <div class="ac-page-actions">
        <button type="button" class="ac-btn ac-btn--secondary" (click)="refresh()">
          <lucide-icon name="refresh-cw" [size]="15"></lucide-icon>
          Actualiser les statuts
        </button>
      </div>
    </div>

    <div class="docs-layout">
      <form [formGroup]="uploadForm" (ngSubmit)="uploadPdf()" class="ac-card upload-card">
        <h2 class="ac-card-title">Importer un document PDF</h2>

        <div class="ac-field">
          <label for="docTitle">Intitulé du document *</label>
          <input id="docTitle" type="text" formControlName="title" placeholder="Ex : Conditions Générales Moto & Auto 2027" />
        </div>

        <div class="ac-field">
          <label for="policyType">Formule couverte *</label>
          <select id="policyType" formControlName="policyType">
            <option value="Tous Risques Premium">Tous Risques Premium</option>
            <option value="Tiers Étendu">Tiers Étendu</option>
            <option value="Tiers Simple">Tiers Simple</option>
            <option value="Transverse">Transverse / Annexes</option>
          </select>
        </div>

        <div class="ac-field">
          <label for="version">Version *</label>
          <input id="version" type="text" formControlName="version" placeholder="Ex : v2026.3" />
        </div>

        <div class="ac-field">
          <label for="pdfFile">Fichier PDF *</label>
          <input id="pdfFile" type="file" accept=".pdf,application/pdf" (change)="onFileSelected($event)" />
          @if (selectedFileName()) {
            <span class="ac-hint">Sélectionné : {{ selectedFileName() }} ({{ selectedFileKb() }} Ko)</span>
          }
        </div>

        <button type="submit" class="ac-btn ac-btn--primary" [disabled]="uploading()">
          @if (uploading()) {
            <span class="ac-spinner"></span>
            Envoi & indexation...
          } @else {
            <lucide-icon name="upload" [size]="16"></lucide-icon>
            Importer et lancer l'indexation RAG
          }
        </button>
      </form>

      <section class="ac-card">
        <div class="ac-card-header">
          <div>
            <h2 class="ac-card-title">Base documentaire RAG ({{ documents().length }})</h2>
            <p class="ac-card-subtitle">Suivi du pipeline d'extraction, chunking et vectorisation</p>
          </div>
        </div>

        <div class="ac-table-wrapper">
          <table class="ac-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Formule / Version</th>
                <th>Pages / Chunks</th>
                <th>Importé le</th>
                <th>État d'indexation</th>
              </tr>
            </thead>
            <tbody>
              @for (doc of documents(); track doc.id) {
                <tr>
                  <td>
                    <strong>{{ doc.title }}</strong>
                    <div class="muted">{{ doc.fileName }} ({{ doc.fileSizeKb }} Ko)</div>
                  </td>
                  <td>{{ doc.policyType }} • <code>{{ doc.version }}</code></td>
                  <td>{{ doc.pageCount }} p. / {{ doc.chunkCount }} chunks</td>
                  <td>{{ doc.uploadedAt | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td><app-status-badge [status]="doc.indexingStatus"></app-status-badge></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .docs-layout {
      display: grid;
      grid-template-columns: 350px 1fr;
      gap: 20px;
      align-items: start;

      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .upload-card {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .muted { font-size: 12px; color: var(--ac-text-muted); }
  `],
})
export class AdminDocumentsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);

  readonly documents = signal<ContractPdfDocument[]>([]);
  readonly uploading = signal(false);
  readonly selectedFileName = signal('');
  readonly selectedFileKb = signal(0);

  readonly uploadForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5)]],
    policyType: ['Tous Risques Premium', Validators.required],
    version: ['v2026.3', Validators.required],
  });

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.adminApi.getContractDocuments().subscribe({
      next: (docs) => this.documents.set(docs),
    });
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.selectedFileName.set(file.name);
    this.selectedFileKb.set(Math.max(1, Math.round(file.size / 1024)));
    if (!this.uploadForm.controls.title.value) {
      this.uploadForm.controls.title.setValue(file.name.replace(/\.pdf$/i, ''));
    }
  }

  uploadPdf(): void {
    if (this.uploadForm.invalid) {
      this.uploadForm.markAllAsTouched();
      return;
    }
    const fileName = this.selectedFileName() || 'Nouveau_Contrat_AutoClaim_2026.pdf';
    const fileSizeKb = this.selectedFileKb() || 1120;

    this.uploading.set(true);
    const val = this.uploadForm.getRawValue();
    this.adminApi
      .uploadContractPdf({
        ...val,
        fileName,
        fileSizeKb,
      })
      .subscribe({
        next: (doc) => {
          this.uploading.set(false);
          this.documents.update((list) => [doc, ...list.filter((d) => d.id !== doc.id)]);
          this.uploadForm.reset({ policyType: 'Tous Risques Premium', version: 'v2026.3' });
          this.selectedFileName.set('');
          this.notifications.success('Document importé', 'L\'indexation RAG a démarré (actualisez dans quelques secondes).');
          setTimeout(() => this.refresh(), 2700);
        },
        error: () => this.uploading.set(false),
      });
  }
}
