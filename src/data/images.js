// First-aid illustrations live in /public/first-aid, described by
// firstAidImages.json (slot -> file, licence, source). The glob keeps the app
// building even if that manifest has not been generated yet.
const found = import.meta.glob('./firstAidImages.json', { eager: true, import: 'default' });
export const IMAGES = Object.values(found)[0] || {};
