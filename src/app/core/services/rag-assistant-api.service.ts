import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RagChatMessage, RagSourceCitation } from '../models/rag.model';

@Injectable({ providedIn: 'root' })
export class RagAssistantApiService {
  private readonly http = inject(HttpClient);

  readonly suggestedQuestions: string[] = [
    'Est-ce que mon contrat couvre les dommages causés à mon véhicule dans ce type d\'accident ?',
    'Quelle franchise s\'applique en cas de choc sur un parking sans tiers identifié ?',
    'Ai-je droit à un véhicule de remplacement pendant les réparations au garage ?',
    'Quel est le délai légal pour déclarer un sinistre automobile ?',
  ];

  askQuestion(question: string, policyNumber?: string): Observable<RagChatMessage> {
    if (!environment.useMockApi) {
      return this.http.post<RagChatMessage>(`${environment.apiBaseUrl}/rag/ask`, {
        question,
        policyNumber,
      });
    }

    const q = question.toLowerCase();
    let content = '';
    let citations: RagSourceCitation[] = [];
    let noRelevantInfo = false;

    if (q.includes('dommage') || q.includes('couvre') || q.includes('accident') || q.includes('collision')) {
      content =
        'Selon votre formule **Tous Risques Premium**, les dommages matériels subis par le véhicule assuré lors d\'une collision avec un véhicule tiers ou un corps fixe sont pris en charge à hauteur de la valeur à neuf pendant 24 mois, déduction faite de la franchise contractuelle de 350 € (récupérable si la responsabilité totale d\'un tiers identifié est établie). *Note : seule l\'instruction du dossier par votre gestionnaire valide l\'indemnisation définitive.*';
      citations = [
        {
          documentId: 'pdf-1',
          documentTitle: 'Conditions Générales AutoClaim — Tous Risques Premium 2026',
          clauseRef: 'Article 4.2 — Garantie Dommages Tous Accidents',
          pageNumber: 14,
          excerpt: 'L\'assureur garantit les dommages directs causés au véhicule assuré résultant d\'une collision avec un autre véhicule, d\'un choc contre un corps fixe ou mobile...',
          relevanceScore: 0.94,
        },
        {
          documentId: 'pdf-3',
          documentTitle: 'Annexe Barème Franchises, Assistance 0 km & Véhicule de Remplacement',
          clauseRef: 'Tableau B — Application des franchises',
          pageNumber: 4,
          excerpt: 'La franchise Dommages Tous Accidents (350 €) n\'est pas due ou est remboursée à l\'assuré lorsque le recours aboutit intégralement contre un tiers identifié.',
          relevanceScore: 0.89,
        },
      ];
    } else if (q.includes('franchise') || q.includes('parking') || q.includes('tiers')) {
      content =
        'En cas de dommage en stationnement sans tiers identifié (délit de fuite), la garantie **Dommages Tous Accidents** s\'applique avec maintien de la franchise de **350 €** (pour la formule Tous Risques Premium). Aucune franchise n\'est appliquée sur les contrats Tiers Étendu uniquement en cas de bris de glace réparé.';
      citations = [
        {
          documentId: 'pdf-1',
          documentTitle: 'Conditions Générales AutoClaim — Tous Risques Premium 2026',
          clauseRef: 'Article 7.1 — Tiers non identifié & Recours',
          pageNumber: 22,
          excerpt: 'En l\'absence d\'identification du tiers responsable, l\'indemnisation demeure soumise à la franchise prévue aux Conditions Particulières.',
          relevanceScore: 0.91,
        },
      ];
    } else if (q.includes('remplacement') || q.includes('prêt') || q.includes('véhicule') || q.includes('assistance')) {
      content =
        'Votre formule inclut l\'**Assistance 0 km & Véhicule de prêt** : en cas d\'immobilisation du véhicule dans un garage agréé suite à un accident garanti, un véhicule de remplacement de catégorie B est mis à disposition jusqu\'à **14 jours consécutifs**.';
      citations = [
        {
          documentId: 'pdf-3',
          documentTitle: 'Annexe Barème Franchises, Assistance 0 km & Véhicule de Remplacement',
          clauseRef: 'Article 11.3 — Véhicule de remplacement',
          pageNumber: 9,
          excerpt: 'Un véhicule de catégorie B est mis à disposition pour la durée réelle d\'immobilisation technique, dans la limite de 14 jours.',
          relevanceScore: 0.93,
        },
      ];
    } else if (q.includes('délai') || q.includes('déclarer') || q.includes('jours')) {
      content =
        'Conformément au Code des assurances (art. L113-2) et aux Conditions Générales AutoClaim, tout accident de la circulation doit être déclaré dans un délai maximum de **5 jours ouvrés** à compter de la survenance ou de la connaissance du sinistre (2 jours ouvrés en cas de vol).';
      citations = [
        {
          documentId: 'pdf-1',
          documentTitle: 'Conditions Générales AutoClaim — Tous Risques Premium 2026',
          clauseRef: 'Article 15.1 — Délais et modalités de déclaration',
          pageNumber: 37,
          excerpt: 'L\'assuré doit déclarer le sinistre dans les 5 jours ouvrés suivant l\'événement, sauf cas fortuit ou de force majeure.',
          relevanceScore: 0.96,
        },
      ];
    } else {
      noRelevantInfo = true;
      content =
        'Aucune clause pertinente n\'a été trouvée dans les documents contractuels indexés pour répondre précisément à cette demande. Reformulez votre question en précisant la garantie recherchée (ex. dommages, bris de glace, vol, franchise, assistance) ou contactez votre gestionnaire.';
    }

    const reply: RagChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'ASSISTANT',
      content,
      timestamp: new Date().toISOString(),
      citations,
      noRelevantInfo,
    };

    return of(reply).pipe(delay(700));
  }
}
