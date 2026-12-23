/**
 * Photos added in the admin live at /photos/. They're already sized for the
 * web, and skip the image optimiser because its copies would outlive a
 * photo that's been deleted.
 */
export const isUploaded = (src: string) => src.startsWith("/photos/");
