import Sequencer from '../components/Sequencer';
import ErrorBoundary from '../components/ui/ErrorBoundary';

export default function Home() {
  return (
    <ErrorBoundary>
      <Sequencer />
    </ErrorBoundary>
  );
}
