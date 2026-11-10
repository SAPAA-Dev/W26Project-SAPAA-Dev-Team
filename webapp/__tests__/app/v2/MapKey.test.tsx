import { fireEvent, render, screen } from '@testing-library/react';
import { MapKey } from '@/app/v2/_components/map/MapControls';

it('(2.0.14 AT1) explains the saved boundary color for each site type', () => {
  render(<MapKey siteTypes={[
    { label: 'Ecological Reserve', colors: ['#2d6f9f'] },
    { label: 'Natural Area', colors: ['#3a8d54'] },
  ]} />);

  fireEvent.click(screen.getByRole('button', { name: 'Map key' }));

  expect(screen.getByText('Site types')).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'Site type colors' })).toHaveTextContent('Ecological Reserve');
  expect(screen.getByRole('list', { name: 'Site type colors' })).toHaveTextContent('Natural Area');
});

it('(2.0.14 AT1) does not show a site-type section when no typed boundary is visible', () => {
  render(<MapKey />);

  fireEvent.click(screen.getByRole('button', { name: 'Map key' }));

  expect(screen.queryByRole('list', { name: 'Site type colors' })).not.toBeInTheDocument();
});
