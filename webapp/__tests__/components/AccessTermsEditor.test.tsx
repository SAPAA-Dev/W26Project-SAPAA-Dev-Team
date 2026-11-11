import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import TermsEditor from '@/app/admin/access-terms/TermsEditor';

const initialAccessTerms: [string, string] = ['First term', 'Second term'];

it('(5.0.8 AT1) shows both terms and submits edits', async () => {
  const save = jest.fn().mockResolvedValue({ success: true, version: 4 });
  render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
  expect(screen.getByLabelText('Access term 1')).toHaveValue(initialAccessTerms[0]);
  expect(screen.getByLabelText('Access term 2')).toHaveValue(initialAccessTerms[1]);
  fireEvent.change(screen.getByLabelText('Access term 1'), { target: { value: 'Changed first term' } });
  fireEvent.change(screen.getByLabelText('Access term 2'), { target: { value: 'Changed second term' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(3, ['Changed first term', 'Changed second term']));
  expect(await screen.findByRole('status')).toHaveTextContent('The terms were saved.');
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  await waitFor(() => expect(save).toHaveBeenLastCalledWith(4, ['Changed first term', 'Changed second term']));
});

it.each([['Access term 1', 'first'], ['Access term 2', 'second']])(
  '(5.0.8 AT2) refuses an empty %s', async (label, ordinal) => {
    const save = jest.fn().mockResolvedValue(undefined);
    render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
    fireEvent.change(screen.getByLabelText(label), { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
    expect(screen.getByRole('alert')).toHaveTextContent(`Enter the ${ordinal} access term.`);
    expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(label)).toHaveFocus();
    expect(save).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(label), { target: { value: 'Corrected term' } });
    expect(screen.getByLabelText(label)).not.toHaveAttribute('aria-invalid');
  }
);

it.each(['Access term 1', 'Access term 2'])('(5.0.8 AT2) limits and validates the length of %s', (label) => {
  const save = jest.fn();
  render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
  expect(screen.getByLabelText(label)).toHaveAttribute('maxlength', '20000');
  fireEvent.change(screen.getByLabelText(label), { target: { value: 'a'.repeat(20_001) } });
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  expect(screen.getByRole('alert')).toHaveTextContent('20000 characters or fewer');
  expect(screen.getByLabelText(label)).toHaveFocus();
  expect(save).not.toHaveBeenCalled();
});

it('(5.0.8 AT2) allows two nonempty terms', async () => {
  const save = jest.fn().mockResolvedValue({ success: true, version: 4 });
  render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(3, initialAccessTerms));
});

it('(5.0.8 AT8) reports a refused save and retains the edits for a retry', async () => {
  const save = jest.fn().mockResolvedValueOnce({ success: false, error: 'Both access terms are required.' })
    .mockResolvedValueOnce({ success: true, version: 4 });
  render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
  fireEvent.change(screen.getByLabelText('Access term 1'), { target: { value: 'New term' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Both access terms are required.');
  expect(screen.getByLabelText('Access term 1')).toHaveValue('New term');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  expect(await screen.findByRole('status')).toHaveTextContent('The terms were saved.');
});

it('(5.0.8 AT8) asks for a reload when a network failure leaves the save result unknown', async () => {
  const save = jest.fn().mockRejectedValue(new Error('unavailable'));
  render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
  fireEvent.change(screen.getByLabelText('Access term 1'), { target: { value: 'New term' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The save could not be confirmed.');
  expect(screen.getByLabelText('Access term 1')).toHaveValue('New term');
  expect(screen.getByRole('button', { name: 'Save terms' })).toBeDisabled();
  expect(screen.getByRole('link', { name: 'Reload page' })).toBeInTheDocument();
});

it('(5.0.8 AT8) asks for a reload when another admin saved first', async () => {
  const save = jest.fn().mockResolvedValue({ success: false, error: 'The terms changed.', reloadRequired: true });
  render(<TermsEditor initialTerms={initialAccessTerms} initialVersion={3} onSave={save} />);
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The terms changed.');
  expect(screen.getByRole('button', { name: 'Save terms' })).toBeDisabled();
});
