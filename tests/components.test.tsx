import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TopBar } from '@/components/navigation/TopBar';
import { GlobalSearchModal } from '@/components/overlays/GlobalSearchModal';
import { PaleontologyLabView } from '@/features/laboratory/PaleontologyLabView';
import { SpeciesExplorerView } from '@/features/species/SpeciesExplorerView';
import { TimelineGeographyView } from '@/features/timeline/TimelineGeographyView';
import { useExplorerStore } from '@/stores/useExplorerStore';

describe('Interactive explorer UI components', () => {
  beforeEach(() => {
    useExplorerStore.setState({
      activeSection: 'world',
      selectedPeriodId: 'jurassic',
      activeBiomeId: 'jurassic-forest',
      selectedSpeciesId: 'tyrannosaurus-rex',
      selectedFossilId: 'fossil-trex-tooth',
      comparisonSpeciesIds: ['tyrannosaurus-rex', 'allosaurus-fragilis'],
      activeLabTab: 'excavation',
      isSearchOpen: false,
      preferences: {
        quality: 'balanced',
        audioEnabled: false,
        audioVolume: 0.35,
        reducedMotion: false,
        non3dMode: true,
        showScientificUncertaintyNotes: true,
      },
    });
  });

  it('switches sections from TopBar navigation and opens search modal', () => {
    render(<TopBar />);
    fireEvent.click(screen.getAllByText('Timeline')[0]);
    expect(useExplorerStore.getState().activeSection).toBe('timeline');

    fireEvent.click(screen.getByText('Search'));
    expect(useExplorerStore.getState().isSearchOpen).toBe(true);
  });

  it('renders TimelineGeographyView and switches geological periods', () => {
    render(<TimelineGeographyView />);
    expect(screen.getByText('Deep Time & Shifting Continents')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle(/Cretaceous/));
    expect(useExplorerStore.getState().selectedPeriodId).toBe('cretaceous');
    expect(
      screen.queryByText('Proportional View: Precambrian spans ~88% of Earth history'),
    ).toBeNull();

    fireEvent.click(screen.getByText('True Proportional Scale (4.56 Ga)'));
    expect(
      screen.getByText('Proportional View: Precambrian spans ~88% of Earth history'),
    ).toBeInTheDocument();
  });

  it('supports filtering and empty-state recovery in SpeciesExplorerView', () => {
    render(<SpeciesExplorerView />);
    expect(screen.getByText('Side-by-Side Species Comparison')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search species atlas');
    fireEvent.change(searchInput, { target: { value: 'zzzz-unknown-taxon' } });
    expect(
      screen.getByText('No prehistoric species match your current filter combination.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText('Reset Species Filters'));
    expect(screen.getAllByText('Allosaurus').length).toBeGreaterThan(0);
  });

  it('completes simulated matrix brushing and displays educational disclaimer in PaleontologyLabView', () => {
    render(<PaleontologyLabView />);
    expect(screen.getByText(/Simulated Educational Activity:/)).toBeInTheDocument();

    // Piece hc-skull sits at gridCell [1, 1], depthLayer 2
    const targetSq = screen.getByText('Sq 2-2').closest('button');
    expect(targetSq).not.toBeNull();
    fireEvent.click(targetSq!);
    fireEvent.click(targetSq!);

    expect(screen.getByText('Right Maxilla & Serrated Teeth')).toBeInTheDocument();
  });

  it('shows GlobalSearchModal results and empty state safely', () => {
    useExplorerStore.setState({ isSearchOpen: true });
    render(<GlobalSearchModal />);
    const input = screen.getByPlaceholderText(/Search dinosaurs, fossils/);
    fireEvent.change(input, { target: { value: 'Dunkleosteus' } });
    expect(screen.getAllByText(/Dunkleosteus/).length).toBeGreaterThan(0);

    fireEvent.change(input, { target: { value: 'qwerty-no-match-999' } });
    expect(screen.getByText(/No matching records found/)).toBeInTheDocument();
  });
});
