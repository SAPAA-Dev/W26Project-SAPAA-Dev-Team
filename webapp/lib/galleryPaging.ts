export const PHOTO_PAGE_SIZE = 50;
export const PHOTO_PRESIGN_CONCURRENCY = 8;
export const PHOTO_CURSOR_HEADER = "X-Next-Cursor";

export function isPhotoIdCursor(value: string | undefined): value is string {
  return value !== undefined && value.length > 0 && value.length <= 19
    && value[0] !== "0" && !/\D/.test(value)
    && (value.length < 19 || value <= "9223372036854775807");
}
