import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { RagChatMessage } from '../../core/models/rag.model';
import { RagAssistantApiService } from '../../core/services/rag-assistant-api.service';

@Component({
  selector: 'app-rag-assistant',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, LucideAngularModule],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Assistant intelligent RAG — Contrats & Garanties</h1>
        <p>Interrogez vos conditions générales d'assurance en langage naturel avec citations vérifiables.</p>
      </div>
    </div>

    <div class="ac-banner ac-banner--info disclaimer-banner">
      <lucide-icon name="info" [size]="18"></lucide-icon>
      <span>
        Cet assistant vous aide à comprendre les clauses de votre contrat grâce à la recherche documentaire (RAG).
        <strong>Il ne prend pas de décision d'indemnisation</strong> ; seul votre gestionnaire instruit et valide votre dossier.
      </span>
    </div>

    <div class="rag-layout">
      <section class="ac-card chat-panel">
        <div class="chat-messages">
          @for (msg of messages(); track msg.id) {
            <div class="msg" [class.msg--user]="msg.sender === 'USER'" [class.msg--assistant]="msg.sender === 'ASSISTANT'">
              <div class="msg__avatar">
                <lucide-icon [name]="msg.sender === 'USER' ? 'users' : 'bot'" [size]="16"></lucide-icon>
              </div>
              <div class="msg__bubble">
                <div class="msg__meta">
                  <strong>{{ msg.sender === 'USER' ? 'Vous' : 'Assistant AutoClaim RAG' }}</strong>
                  <span>{{ msg.timestamp | date: 'HH:mm' }}</span>
                </div>
                <p class="msg__text">{{ msg.content }}</p>

                @if (msg.noRelevantInfo) {
                  <div class="ac-banner ac-banner--warning msg__empty-warn">
                    <lucide-icon name="triangle-alert" [size]="16"></lucide-icon>
                    <span>Aucune clause contractuelle correspondante n'a été retrouvée dans les documents indexés.</span>
                  </div>
                }

                @if (msg.citations && msg.citations.length > 0) {
                  <div class="citations">
                    <span class="citations__title">Références et clauses sources utilisées :</span>
                    @for (c of msg.citations; track c.clauseRef) {
                      <div class="citation-card">
                        <div class="citation-card__top">
                          <strong>{{ c.documentTitle }}</strong>
                          <span class="page-pill">Page {{ c.pageNumber }}</span>
                        </div>
                        <div class="citation-card__clause">{{ c.clauseRef }}</div>
                        <blockquote>« {{ c.excerpt }} »</blockquote>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          @if (loading()) {
            <div class="msg msg--assistant">
              <div class="msg__avatar">
                <lucide-icon name="bot" [size]="16"></lucide-icon>
              </div>
              <div class="msg__bubble msg__loading">
                <span class="ac-spinner"></span>
                Recherche des clauses pertinentes dans vos contrats PDF...
              </div>
            </div>
          }
        </div>

        <form [formGroup]="chatForm" (ngSubmit)="sendMessage()" class="chat-input-bar">
          <input
            type="text"
            formControlName="question"
            placeholder="Posez votre question sur votre contrat (ex : garanties, franchise, véhicule de prêt)..."
          />
          <button type="submit" class="ac-btn ac-btn--primary" [disabled]="loading() || chatForm.invalid">
            <lucide-icon name="send" [size]="16"></lucide-icon>
            Envoyer
          </button>
        </form>
      </section>

      <aside class="ac-card suggestions-panel">
        <h2 class="ac-card-title">Suggestions de questions</h2>
        <p class="ac-card-subtitle">Cliquez sur une question pour tester l'assistant</p>

        <div class="suggestions-list">
          @for (q of ragApi.suggestedQuestions; track q) {
            <button type="button" class="suggestion-btn" [disabled]="loading()" (click)="askSuggestion(q)">
              <lucide-icon name="sparkles" [size]="15"></lucide-icon>
              <span>{{ q }}</span>
            </button>
          }
        </div>
      </aside>
    </div>
  `,
  styles: [`
    .disclaimer-banner { margin-bottom: 18px; }

    .rag-layout {
      display: grid;
      grid-template-columns: 1fr 310px;
      gap: 20px;
      align-items: start;

      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .chat-panel {
      display: flex;
      flex-direction: column;
      height: 620px;
      padding: 0;
      overflow: hidden;
    }

    .chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      background: var(--ac-bg);
    }

    .msg {
      display: flex;
      gap: 10px;
      max-width: 88%;

      &--user {
        align-self: flex-end;
        flex-direction: row-reverse;

        .msg__avatar { background: var(--ac-blue-600); color: #fff; }
        .msg__bubble { background: var(--ac-navy-900); color: #fff; border-color: transparent; }
        .msg__meta span { color: #cbd5e1; }
      }

      &--assistant {
        align-self: flex-start;

        .msg__avatar { background: var(--ac-blue-100); color: var(--ac-blue-700); }
        .msg__bubble { background: var(--ac-surface); }
      }

      &__avatar {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }

      &__bubble {
        padding: 13px 16px;
        border-radius: 12px;
        border: 1px solid var(--ac-border);
        box-shadow: var(--ac-shadow-xs);
      }

      &__meta {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        font-size: 11.5px;
        margin-bottom: 4px;
        span { color: var(--ac-text-muted); }
      }

      &__text {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.55;
      }

      &__loading {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        color: var(--ac-text-secondary);
      }

      &__empty-warn { margin-top: 10px; }
    }

    .citations {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--ac-border);
      display: flex;
      flex-direction: column;
      gap: 8px;

      &__title { font-size: 12px; font-weight: 700; color: var(--ac-navy-900); }
    }

    .citation-card {
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--ac-bg);
      border: 1px solid var(--ac-border);
      font-size: 12.5px;

      &__top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        strong { color: var(--ac-navy-900); }
      }

      &__clause { font-weight: 600; color: var(--ac-blue-600); margin: 2px 0 4px; }

      blockquote {
        margin: 0;
        color: var(--ac-text-secondary);
        font-style: italic;
      }
    }

    .page-pill {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--ac-blue-50);
      color: var(--ac-blue-700);
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
    }

    .chat-input-bar {
      display: flex;
      gap: 10px;
      padding: 14px 16px;
      border-top: 1px solid var(--ac-border);
      background: var(--ac-surface);

      input {
        flex: 1;
        padding: 10px 14px;
        border: 1px solid var(--ac-border-strong);
        border-radius: 8px;
        font-size: 13.5px;
      }
    }

    .suggestions-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 14px;
    }

    .suggestion-btn {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      text-align: left;
      padding: 11px 12px;
      border-radius: 9px;
      border: 1px solid var(--ac-border);
      background: var(--ac-bg);
      font-size: 13px;
      color: var(--ac-navy-900);
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      lucide-icon { color: var(--ac-blue-600); flex-shrink: 0; margin-top: 2px; }

      &:hover:not(:disabled) {
        background: var(--ac-blue-50);
        border-color: var(--ac-blue-500);
      }
    }
  `],
})
export class RagAssistantComponent {
  readonly ragApi = inject(RagAssistantApiService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly messages = signal<RagChatMessage[]>([
    {
      id: 'welcome-rag',
      sender: 'ASSISTANT',
      content:
        'Bonjour ! Je suis l\'assistant documentaire AutoClaim. Posez-moi vos questions sur vos garanties, plafonds, franchises ou délais de déclaration : je vous répondrai uniquement sur la base des documents contractuels indexés.',
      timestamp: new Date().toISOString(),
    },
  ]);

  readonly chatForm = this.fb.nonNullable.group({
    question: ['', [Validators.required, Validators.minLength(3)]],
  });

  askSuggestion(question: string): void {
    this.chatForm.controls.question.setValue(question);
    this.sendMessage();
  }

  sendMessage(): void {
    if (this.chatForm.invalid || this.loading()) return;
    const text = this.chatForm.controls.question.value.trim();
    if (!text) return;

    this.messages.update((list) => [
      ...list,
      {
        id: `usr-${Date.now()}`,
        sender: 'USER',
        content: text,
        timestamp: new Date().toISOString(),
      },
    ]);
    this.chatForm.reset();
    this.loading.set(true);

    this.ragApi.askQuestion(text, 'POL-2026-884120').subscribe({
      next: (reply) => {
        this.loading.set(false);
        this.messages.update((list) => [...list, reply]);
      },
      error: () => {
        this.loading.set(false);
        this.messages.update((list) => [
          ...list,
          {
            id: `err-${Date.now()}`,
            sender: 'ASSISTANT',
            content: 'Le service RAG est momentanément indisponible. Veuillez réessayer.',
            timestamp: new Date().toISOString(),
            noRelevantInfo: true,
          },
        ]);
      },
    });
  }
}
