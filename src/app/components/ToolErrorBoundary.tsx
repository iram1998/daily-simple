import * as React from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';
import {Button} from '../../components/ui/Button';

interface Props {
  toolId: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ToolErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {hasError: false, errorMessage: ''};
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan saat merender alat ini.',
    };
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.toolId !== this.props.toolId && this.state.hasError) {
      this.setState({hasError: false, errorMessage: ''});
    }
  }

  handleReset = () => {
    this.setState({hasError: false, errorMessage: ''});
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 text-center max-w-lg mx-auto my-8">
          <div className="w-11 h-11 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto mb-3">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Alat mengalami gangguan
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 font-mono break-words">
            {this.state.errorMessage}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
            Alat lain tetap berjalan normal. Anda dapat memuat ulang modul ini tanpa mengganggu data lain.
          </p>
          <Button variant="outline" size="sm" onClick={this.handleReset} className="mt-4">
            <RotateCcw className="w-3.5 h-3.5" />
            Muat Ulang Modul
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
