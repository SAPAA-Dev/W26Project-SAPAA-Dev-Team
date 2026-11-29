import React from "react";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

jest.mock("@/utils/supabase/sites", () => ({
  getSitesOnline: jest.fn(),
}));
jest.mock("@/utils/supabase/users", () => ({
  getCurrentUserUid: jest.fn(),
}));
jest.mock("@/utils/supabase/media", () => ({
  insertHomepageImageUpload: jest.fn(),
}));

global.URL.createObjectURL = jest.fn(() => "blob:mock-url");
global.URL.revokeObjectURL = jest.fn();

import UploadImages from "@/components/UploadImages";
import { getSitesOnline } from "@/utils/supabase/sites";
import { getCurrentUserUid } from "@/utils/supabase/users";
import { insertHomepageImageUpload } from "@/utils/supabase/media";
import { useRouter } from "next/navigation";

const mockSites = [
  { id: 207, namesite: "Riverlot 56 (NA)", county: "Sturgeon County" },
];

function makeFile(name = "test.jpg", type = "image/jpeg") {
  return new File(["content"], name, { type });
}

describe("W26 US 2.0.8 - User Upload of Standalone Site Images", () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (getSitesOnline as jest.Mock).mockResolvedValue(mockSites);
    (getCurrentUserUid as jest.Mock).mockResolvedValue("user-uuid-123");
    (insertHomepageImageUpload as jest.Mock).mockResolvedValue([]);
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });

    global.fetch = jest.fn().mockImplementation((url: string) => {
      if (url.includes("presign-homepage-images")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            uploadUrl: "https://s3.example.com/upload",
            key: "homepage-image-uploads/207/user-uuid-123/test-mock-uuid.jpg",
          }),
        });
      }
      return Promise.resolve({ ok: true });
    });
  });

  it("(#371 AT2) opens the photo dialog with its own field colours inside the night theme", async () => {
    render(<div className="v2" data-theme="night"><UploadImages /></div>);
    fireEvent.click(screen.getByText("Upload Images"));
    expect(screen.getByText(/Drop images here/i).closest('.classic-surface')).not.toBeNull();
    await waitFor(() => {
      expect(screen.getByText("Upload Site Images")).toBeInTheDocument();
      expect(screen.getByText(/Drop images here/i)).toBeInTheDocument();
    });
  });

  it.each(['{Enter}', ' '])('(F7 AT1) opens the empty photo picker with %s', async (key) => {
    const user = userEvent.setup();
    render(<UploadImages />);
    await user.click(screen.getByRole('button', { name: 'Upload Images' }));
    const picker = screen.getByRole('button', { name: /Drop images here or browse files/i });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const click = jest.spyOn(input, 'click');
    await user.tab();
    expect(picker).toHaveFocus();
    await user.keyboard(key);
    expect(click).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
  });

  it('(F7 AT1) keeps the empty picker after a cancelled choice or a non-image file', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<UploadImages open />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [] } });
    await user.upload(input, makeFile('notes.txt', 'text/plain'));
    expect(screen.getByRole('button', { name: /browse files/i })).toBeInTheDocument();
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
  });

  it('(#672) advertises and accepts the three photo formats used by the upload routes', async () => {
    const user = userEvent.setup();
    render(<UploadImages open />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(screen.getByText('JPEG, PNG or WebP')).toBeVisible();
    expect(input).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');

    await user.upload(input, [makeFile(), makeFile('map.png', 'image/png'), makeFile('trail.webp', 'image/webp')]);
    expect(await screen.findByText('Image 1 of 3')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('(#672) refuses dropped and picked HEIC files before creating a preview or requesting upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<UploadImages open />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const picker = screen.getByRole('button', { name: /browse files/i });
    const heic = makeFile('trail.heic', 'image/heic');

    fireEvent.drop(picker, { dataTransfer: { files: [heic] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Choose JPEG, PNG or WebP images.');
    await user.upload(input, heic);
    expect(picker).toBeVisible();
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('(F7 AT1) keeps the current photo when Add more photos rejects every file', async () => {
    render(<UploadImages open />);
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [makeFile()] } });
    await screen.findByText(/Image 1 of 1/i);
    fireEvent.change(screen.getByPlaceholderText('Owner of Digital File'), { target: { value: 'Ann' } });

    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [makeFile('notes.txt', 'text/plain')] } });

    expect(screen.getByText(/Image 1 of 1/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Owner of Digital File')).toHaveValue('Ann');
    expect(screen.getByRole('button', { name: 'Remove photo' })).toBeInTheDocument();
  });

  it('(F7 AT2) keeps both arrows focusable and stops navigation at the ends of the list', async () => {
    const user = userEvent.setup();
    render(<UploadImages open />);
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [makeFile('one.jpg'), makeFile('two.jpg'), makeFile('three.jpg')] },
    });
    await screen.findByText(/Image 1 of 3/i);

    const next = screen.getByRole('button', { name: 'Next upload photo' });
    act(() => next.focus());
    await user.keyboard('{Enter}');
    expect(screen.getByText(/Image 2 of 3/i)).toBeInTheDocument();
    expect(next).toHaveFocus();
    expect(screen.getByRole('combobox', { name: /Site/ })).not.toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByText('Image 3 of 3')).toBeInTheDocument();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).toBeEnabled();
    expect(next).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Image 3 of 3')).toBeInTheDocument();

    const previous = screen.getByRole('button', { name: 'Previous upload photo' });
    act(() => previous.focus());
    await user.keyboard(' ');
    expect(screen.getByText('Image 2 of 3')).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Image 1 of 3')).toBeInTheDocument();
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(previous).toBeEnabled();
    expect(previous).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByText('Image 1 of 3')).toBeInTheDocument();
  });

  it('(F7 AT2) selects a site with Arrow and Enter and enables a complete upload', async () => {
    const user = userEvent.setup();
    render(<UploadImages open />);
    await user.upload(document.querySelector('input[type="file"]')!, makeFile());
    const search = screen.getByRole('combobox', { name: /Site/ });
    await user.type(search, 'Riverlot');
    await screen.findByRole('option', { name: /Riverlot/ });
    await user.keyboard('{ArrowDown}');
    const option = screen.getByRole('option', { selected: true });
    expect(search).toHaveAttribute('aria-activedescendant', option.id);
    expect(search).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear site' })).toHaveFocus();
    await user.type(screen.getByLabelText(/Photographer/), 'Ann');
    await user.type(screen.getByLabelText(/Identifier/), 'Trail');
    await user.type(screen.getByLabelText(/Caption/), 'A clear trail.');
    expect(screen.getByLabelText(/Date of Visit/)).not.toHaveValue('');
    expect(screen.getByRole('button', { name: 'Add more photos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove photo' })).toBeInTheDocument();
    expect(screen.getByTestId('upload-submit-btn')).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Clear site' }));
    expect(screen.getByRole('combobox', { name: /Site/ })).toHaveFocus();
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
  });

  it('(F7 AT2) rejects an unmatched site and closes suggestions with Escape or Tab', async () => {
    const user = userEvent.setup();
    render(<UploadImages open />);
    await user.upload(document.querySelector('input[type="file"]')!, makeFile());
    const search = screen.getByRole('combobox', { name: /Site/ });
    await user.type(search, 'No such site');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
    await user.clear(search);
    await user.type(search, 'Riverlot');
    await user.keyboard('{ArrowUp}{Escape}');
    expect(search).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{ArrowDown}');
    expect(search).toHaveAttribute('aria-expanded', 'true');
    await user.tab();
    expect(search).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
  });

  it('(F7 AT3) opens a named modal and returns focus after Escape or close', async () => {
    const user = userEvent.setup();
    render(<UploadImages />);
    const trigger = screen.getByRole('button', { name: 'Upload Images' });
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Upload Site Images' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent(dialog, new Event('close'));
    expect(dialog).toBeVisible();
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Close photo upload' }));
    expect(trigger).toHaveFocus();
  });

  it('(F7 AT3) reopens after repeated Escape during upload and permits close after failure', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    let finishRequest!: (response: { ok: boolean; json: () => Promise<{ error: string }> }) => void;
    (global.fetch as jest.Mock).mockImplementationOnce(() => new Promise((resolve) => { finishRequest = resolve; }));
    render(<UploadImages open onClose={onClose} />);
    await user.upload(document.querySelector('input[type="file"]')!, makeFile());
    await user.click(screen.getByRole('combobox', { name: /Site/ }));
    await user.click(await screen.findByRole('option', { name: /Riverlot/ }));
    await user.type(screen.getByLabelText(/Photographer/), 'Ann');
    await user.type(screen.getByLabelText(/Identifier/), 'Trail');
    await user.type(screen.getByLabelText(/Caption/), 'A clear trail.');
    await user.click(screen.getByTestId('upload-submit-btn'));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith('/api/s3/presign-homepage-images', expect.anything()));
    const dialog = screen.getByRole('dialog');
    const cancel = new Event('cancel', { cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(screen.getByRole('button', { name: 'Close photo upload' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent(dialog, new Event('cancel'));
    (dialog as HTMLDialogElement).close();
    fireEvent(dialog, new Event('close'));
    expect(dialog).toHaveAttribute('open');
    expect(onClose).not.toHaveBeenCalled();

    finishRequest({ ok: false, json: async () => ({ error: 'Upload failed. Try again.' }) });
    expect(await screen.findByText('Upload failed. Try again.')).toBeVisible();
    expect(screen.getByLabelText(/Caption/)).toHaveValue('A clear trail.');
    expect(screen.getByTestId('upload-submit-btn')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Close photo upload' })).toBeEnabled();
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows image editor and disables upload when file is added but fields are empty", async () => {
    render(<UploadImages />);
    fireEvent.click(screen.getByText("Upload Images"));
    await waitFor(() => expect(screen.getByText(/Drop images here/i)).toBeInTheDocument());

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [makeFile()] } });

    await waitFor(() => {
      expect(screen.getByText(/Image 1 of 1/i)).toBeInTheDocument();
      expect(screen.getByText(/1 image selected · 0 complete/i)).toBeInTheDocument();
      expect(screen.getByTestId("upload-submit-btn")).toBeDisabled();
    });
  });

  it("shows character limit warning when photographer or identifier hits max chars", async () => {
    render(<UploadImages />);
    fireEvent.click(screen.getByText("Upload Images"));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [makeFile()] } });
    await waitFor(() => expect(screen.getByText(/Image 1 of 1/i)).toBeInTheDocument());

    fireEvent.change(screen.getByPlaceholderText("Owner of Digital File"), {
      target: { value: "abcdefghijklmnopqrstuvwxy" }, // 25 non-space chars
    });
    fireEvent.change(screen.getByPlaceholderText("Short Description"), {
      target: { value: "abcdefghijklmnopqrst" }, // 20 non-space chars
    });

    await waitFor(() => {
      expect(screen.getAllByText("Character limit reached")).toHaveLength(2);
    });
  });

  it("closes modal and returns to dropzone when cancel is clicked", async () => {
    render(<UploadImages />);
    fireEvent.click(screen.getByText("Upload Images"));
    await waitFor(() => expect(screen.getByText("Cancel")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Cancel"));

    await waitFor(() => {
      expect(screen.queryByText("Upload Site Images")).not.toBeInTheDocument();
    });
  });

  it.each([false, true])("(F7 AT4) submits all metadata and the photo checksum with controlled mode %s", async (controlled) => {
    const onUploaded = jest.fn();
    const onClose = jest.fn();
    render(<UploadImages {...(controlled ? { open: true, onUploaded, onClose } : {})} />);
    if (!controlled) fireEvent.click(screen.getByText("Upload Images"));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [makeFile()] } });
    await waitFor(() => expect(screen.getByText(/Image 1 of 1/i)).toBeInTheDocument());

    fireEvent.change(screen.getByPlaceholderText("Search by site name or county..."), {
      target: { value: "Riverlot" },
    });
    await waitFor(() => expect(screen.getByText("Riverlot 56 (NA)")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Riverlot 56 (NA)"));

    fireEvent.change(screen.getByPlaceholderText("Owner of Digital File"), { target: { value: "Vishal" } });
    fireEvent.change(screen.getByPlaceholderText("Short Description"), { target: { value: "ATV Track" } });
    fireEvent.change(screen.getByPlaceholderText("Longer Description. What is it, why is it important?"), { target: { value: "Some description" } });

    await waitFor(() => expect(screen.getByTestId("upload-submit-btn")).not.toBeDisabled());
    fireEvent.click(screen.getByTestId("upload-submit-btn"));

    await waitFor(() => {
      expect(insertHomepageImageUpload).toHaveBeenCalled();
      if (controlled) {
        expect(onUploaded).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockPush).not.toHaveBeenCalled();
      } else expect(mockPush).toHaveBeenCalledWith("/sites?image-upload=true");
    });
    const [requestUrl, request] = (global.fetch as jest.Mock).mock.calls[0];
    expect(requestUrl).toBe('/api/s3/presign-homepage-images');
    expect(JSON.parse(request.body).checksumCRC32).toBe('/sUwqQ==');
    expect((global.fetch as jest.Mock).mock.calls[1]).toEqual([
      'https://s3.example.com/upload',
      expect.objectContaining({ method: 'PUT', body: expect.any(File) }),
    ]);
  });

  it('(F7 AT4) keeps the form and metadata when S3 rejects the upload', async () => {
    const onClose = jest.fn();
    render(<UploadImages open onClose={onClose} />);
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [makeFile()] } });
    fireEvent.change(screen.getByPlaceholderText('Search by site name or county...'), { target: { value: 'Riverlot' } });
    const site = await screen.findByText('Riverlot 56 (NA)');
    fireEvent.mouseDown(site);
    fireEvent.click(site);
    fireEvent.change(screen.getByPlaceholderText('Owner of Digital File'), { target: { value: 'Ann' } });
    fireEvent.change(screen.getByPlaceholderText('Short Description'), { target: { value: 'Trail' } });
    fireEvent.change(screen.getByPlaceholderText('Longer Description. What is it, why is it important?'), { target: { value: 'A clear trail.' } });
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ uploadUrl: 'https://s3.example.com/upload', key: 'homepage-image-uploads/207/user-uuid-123/photo.jpg' }) })
      .mockResolvedValueOnce({ ok: false, status: 400, text: async () => '<Error><Code>BadDigest</Code></Error>' });
    fireEvent.click(screen.getByTestId('upload-submit-btn'));
    await screen.findByText(/S3 upload failed \(400\)/);
    expect(insertHomepageImageUpload).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Longer Description. What is it, why is it important?')).toHaveValue('A clear trail.');
    expect(screen.getByTestId('upload-submit-btn')).toBeEnabled();
  });
  it('(V3-10 AT1) copies shared fields to the remaining photos without copying captions', async () => {
    render(<UploadImages open />);
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [makeFile('one.jpg'), makeFile('two.jpg')] } });
    await waitFor(() => expect(screen.getByText(/Image 1 of 2/i)).toBeInTheDocument());
    fireEvent.change(screen.getByPlaceholderText('Search by site name or county...'), { target: { value: 'Riverlot' } });
    await waitFor(() => expect(screen.getByText('Riverlot 56 (NA)')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Riverlot 56 (NA)'));
    fireEvent.change(screen.getByPlaceholderText('Owner of Digital File'), { target: { value: 'Ann' } });
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2023-07-23' } });
    fireEvent.change(screen.getByPlaceholderText('Longer Description. What is it, why is it important?'), { target: { value: 'Unique caption' } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy site, date and photographer to remaining photos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next upload photo' }));
    expect(screen.getByPlaceholderText('Owner of Digital File')).toHaveValue('Ann');
    expect(document.querySelector('input[type="date"]')).toHaveValue('2023-07-23');
    expect(screen.getByText('Riverlot 56 (NA)')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Longer Description. What is it, why is it important?')).toHaveValue('');
    expect(screen.getByTestId('upload-submit-btn')).toBeDisabled();
  });

});
