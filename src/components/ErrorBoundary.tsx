import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Errore imprevisto nella sezione online.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly =
        'Si è verificato un errore di comunicazione con il servizio online delle Coppe.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly =
          'Quota giornaliera del database online raggiunta. Riprova domani.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly =
          'Accesso online negato dai permessi di sicurezza. Verifica di essere connesso con un account Google verificato.';
      }

      return (
        <div className="bg-[#111B27] border border-rose-500/40 rounded-xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-300">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-white">
              Connessione Coppe Online Interrotta
            </h2>
            <p className="text-sm text-slate-300 max-w-lg mx-auto">{friendly}</p>
          </div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Riprova
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
